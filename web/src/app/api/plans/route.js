import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";

export async function GET(request) {
  const session = await auth();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const search = searchParams.get("search");

  try {
    const userRows =
      await sql`SELECT org_id, role FROM auth_users WHERE id = ${session.user.id}`;
    const user = userRows[0];
    if (!user)
      return Response.json({ error: "User not found" }, { status: 404 });

    let query = `
      SELECT p.*, o.name as org_name,
        (SELECT COALESCE(SUM(pi.estimated_value), 0) FROM plan_items pi WHERE pi.plan_id = p.id) as total_estimated_value,
        (SELECT COUNT(*) FROM plan_items pi WHERE pi.plan_id = p.id) as items_count
      FROM procurement_plans p
      JOIN organizations o ON p.org_id = o.id
      WHERE 1=1
    `;
    const params = [];

    // Auditors/admins see all; officers see own org
    if (!["admin", "auditor"].includes(user.role)) {
      params.push(user.org_id);
      query += ` AND p.org_id = $${params.length}`;
    }
    if (status) {
      params.push(status);
      query += ` AND p.status = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      query += ` AND p.title ILIKE $${params.length}`;
    }
    query += " ORDER BY p.created_at DESC";

    const rows = await sql(query, params);
    return Response.json({ items: rows });
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Failed to fetch plans" }, { status: 500 });
  }
}

export async function POST(request) {
  const session = await auth();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const userRows =
      await sql`SELECT org_id, role FROM auth_users WHERE id = ${session.user.id}`;
    const user = userRows[0];
    if (!["admin", "procurement_officer"].includes(user.role)) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { title, year } = body;
    if (!title || !year)
      return Response.json(
        { error: "title and year are required" },
        { status: 400 },
      );

    const rows = await sql`
      INSERT INTO procurement_plans (org_id, title, year, status, total_estimated_value)
      VALUES (${user.org_id}, ${title}, ${year}, 'draft', 0)
      RETURNING *
    `;
    const plan = rows[0];

    await sql`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, new_values)
      VALUES (${session.user.id}, 'PLAN_CREATE', 'plan', ${plan.id}, ${JSON.stringify({ title, year })})
    `;

    return Response.json(plan, { status: 201 });
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Failed to create plan" }, { status: 500 });
  }
}
