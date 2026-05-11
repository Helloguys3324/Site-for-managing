import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";
import { getDashboardStats, isMTenderEnabled } from "@/lib/mtender/repository.js";

export async function GET() {
  try {
    // ── MTender mode ──────────────────────────────────────────────────
    if (isMTenderEnabled()) {
      const stats = await getDashboardStats();
      if (stats) return Response.json(stats);
      // Fall through to DB if MTender fails
    }

    // ── Original DB mode ──────────────────────────────────────────────
    const session = await auth();
    if (!session)
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    const userRows =
      await sql`SELECT org_id, role FROM auth_users WHERE id = ${session.user.id}`;
    const user = userRows[0];

    const [tenderStats, offerStats, contractStats, recentAudit] =
      await Promise.all([
        sql`SELECT COUNT(*) FILTER (WHERE status = 'submission_open') as submission_open,
                 COUNT(*) FILTER (WHERE status = 'published') as published,
                 COUNT(*) FILTER (WHERE status = 'under_evaluation') as under_evaluation,
                 COUNT(*) FILTER (WHERE status = 'awarded') as awarded,
                 COUNT(*) FILTER (WHERE status NOT IN ('cancelled','completed')) as active,
                 COUNT(*) as total,
                 COALESCE(SUM(estimated_value) FILTER (WHERE status NOT IN ('cancelled','completed')), 0) as total_value
          FROM tenders`,
        user.role === "bidder"
          ? sql`SELECT COUNT(*) as total, COUNT(*) FILTER (WHERE status = 'submitted') as submitted
              FROM offers WHERE bidder_org_id = ${user.org_id}`
          : sql`SELECT COUNT(*) as total, COUNT(*) FILTER (WHERE status = 'submitted') as submitted
              FROM offers`,
        sql`SELECT COUNT(*) as total,
                 COALESCE(SUM(value),0) as total_value
          FROM contracts WHERE status = 'active'`,
        sql`SELECT al.action, al.entity_type, al.entity_id, al.timestamp, au.email as user_email, au.role as user_role
          FROM audit_logs al
          LEFT JOIN auth_users au ON al.user_id = au.id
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
