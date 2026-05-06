import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";

export async function GET(request) {
  const session = await auth();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") || "overview";

  try {
    const userRows =
      await sql`SELECT org_id, role FROM auth_users WHERE id = ${session.user.id}`;
    const user = userRows[0];
    if (!["admin", "procurement_officer", "auditor"].includes(user.role)) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    if (type === "overview") {
      const [tenderStats, offerStats, contractStats, planStats] =
        await Promise.all([
          sql`SELECT status, COUNT(*) as count, COALESCE(SUM(estimated_value),0) as total_value
            FROM tenders GROUP BY status`,
          sql`SELECT status, COUNT(*) as count FROM offers GROUP BY status`,
          sql`SELECT status, COUNT(*) as count, COALESCE(SUM(value),0) as total_value
            FROM contracts GROUP BY status`,
          sql`SELECT status, COUNT(*) as count FROM procurement_plans GROUP BY status`,
        ]);
      return Response.json({
        tenderStats,
        offerStats,
        contractStats,
        planStats,
      });
    }

    if (type === "budget") {
      const budgetData = await sql`
        SELECT
          p.title as plan_title,
          p.year,
          p.total_estimated_value as planned_value,
          COALESCE(SUM(c.value),0) as awarded_value,
          COUNT(DISTINCT c.id) as contracts_count
        FROM procurement_plans p
        LEFT JOIN plan_items pi ON pi.plan_id = p.id
        LEFT JOIN tenders t ON t.plan_item_id = pi.id
        LEFT JOIN contracts c ON c.tender_id = t.id
        GROUP BY p.id, p.title, p.year, p.total_estimated_value
        ORDER BY p.year DESC
      `;
      return Response.json({ budgetData });
    }

    if (type === "suppliers") {
      const supplierData = await sql`
        SELECT
          org.name as supplier_name,
          COUNT(DISTINCT o.id) as offers_count,
          COUNT(DISTINCT c.id) as contracts_count,
          COALESCE(SUM(c.value), 0) as total_contract_value,
          COALESCE(AVG(es.score), 0) as avg_score
        FROM organizations org
        JOIN offers o ON o.bidder_org_id = org.id
        LEFT JOIN contracts c ON c.offer_id = o.id
        LEFT JOIN evaluation_scores es ON es.offer_id = o.id
        GROUP BY org.id, org.name
        ORDER BY contracts_count DESC
        LIMIT 20
      `;
      return Response.json({ supplierData });
    }

    if (type === "timeline") {
      const year = new Date().getFullYear();
      const timelineData = await sql`
        SELECT
          DATE_TRUNC('month', created_at) as month,
          COUNT(CASE WHEN TRUE THEN 1 END) as tenders_created,
          COUNT(CASE WHEN status IN ('awarded','completed') THEN 1 END) as tenders_awarded
        FROM tenders
        WHERE EXTRACT(year FROM created_at) = ${year}
        GROUP BY DATE_TRUNC('month', created_at)
        ORDER BY month
      `;
      return Response.json({ timelineData });
    }

    if (type === "audit_summary") {
      const auditSummary = await sql`
        SELECT
          au.email,
          au.role,
          COUNT(al.id) as actions_count,
          MAX(al.timestamp) as last_action
        FROM auth_users au
        LEFT JOIN audit_logs al ON al.user_id = au.id
        GROUP BY au.id, au.email, au.role
        ORDER BY actions_count DESC
        LIMIT 20
      `;
      return Response.json({ auditSummary });
    }

    return Response.json({ error: "Unknown report type" }, { status: 400 });
  } catch (err) {
    console.error(err);
    return Response.json(
      { error: "Failed to generate report" },
      { status: 500 },
    );
  }
}
