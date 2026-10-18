import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";

export async function GET() {
  const session = await auth();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const userRows =
      await sql`SELECT org_id, role FROM auth_users WHERE id = ${session.user.id}`;
    const user = userRows[0];
    
    if (!user) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    const [tenderStats, offerStats, contractStats, recentAudit] =
      await Promise.all([
        sql`SELECT COUNT(CASE WHEN status = 'submission_open' THEN 1 END) as submission_open,
                 COUNT(CASE WHEN status = 'published' THEN 1 END) as published,
                 COUNT(CASE WHEN status = 'under_evaluation' THEN 1 END) as under_evaluation,
                 COUNT(CASE WHEN status = 'awarded' THEN 1 END) as awarded,
                 COUNT(CASE WHEN status NOT IN ('cancelled','completed') THEN 1 END) as active,
                 COUNT(*) as total,
                 COALESCE(SUM(CASE WHEN status NOT IN ('cancelled','completed') THEN estimated_value END), 0) as total_value
          FROM tenders`,
        user.role === "bidder"
          ? sql`SELECT COUNT(*) as total, COUNT(CASE WHEN status = 'submitted' THEN 1 END) as submitted
              FROM offers WHERE bidder_org_id = ${user.org_id}`
          : sql`SELECT COUNT(*) as total, COUNT(CASE WHEN status = 'submitted' THEN 1 END) as submitted
              FROM offers`,
        sql`SELECT COUNT(*) as total,
                 COALESCE(SUM(value),0) as total_value
          FROM contracts WHERE status = 'active'`,
        sql`SELECT al.action, al.entity_type, al.entity_id, al.timestamp,
                 au.email as user_email, au.name as user_name, au.role as user_role,
                 o.name as org_name
          FROM audit_logs al
          LEFT JOIN auth_users au ON al.user_id = au.id
          LEFT JOIN organizations o ON au.org_id = o.id
          ORDER BY al.timestamp DESC LIMIT 10`,
      ]);

    return Response.json({
      tenders: tenderStats[0],
      offers: offerStats[0],
      contracts: contractStats[0],
      recentActivity: recentAudit,
    });
  } catch (err) {
    console.error(err);
    return Response.json(
      { error: "Failed to fetch dashboard stats" },
      { status: 500 },
    );
  }
}
