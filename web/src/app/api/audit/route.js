import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";

export async function GET(request) {
  const session = await auth();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const entity_type = searchParams.get("entity_type");
  const entity_id = searchParams.get("entity_id");
  const action = searchParams.get("action");
  const limit = parseInt(searchParams.get("limit") || "50");
  const offset = parseInt(searchParams.get("offset") || "0");

  try {
    const userRows =
      await sql`SELECT role FROM auth_users WHERE id = ${session.user.id}`;
    const user = userRows[0];
    if (!["admin", "auditor"].includes(user.role)) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    let query = `
      SELECT al.*, au.email as user_email, au.role as user_role
      FROM audit_logs al
      LEFT JOIN auth_users au ON al.user_id = au.id
      WHERE 1=1
    `;
    const params = [];

    if (entity_type) {
      params.push(entity_type);
      query += ` AND al.entity_type = $${params.length}`;
    }
    if (entity_id) {
      params.push(entity_id);
      query += ` AND al.entity_id = $${params.length}`;
    }
    if (action) {
      params.push(`%${action}%`);
      query += ` AND al.action ILIKE $${params.length}`;
    }

    // Total count
    const countQuery = query.replace(
      "SELECT al.*, au.email as user_email, au.role as user_role",
      "SELECT COUNT(*) as total",
    );
    const countResult = await sql(countQuery, params);
    const total = parseInt(countResult[0].total);

    params.push(limit);
    query += ` ORDER BY al.timestamp DESC LIMIT $${params.length}`;
    params.push(offset);
    query += ` OFFSET $${params.length}`;

    const rows = await sql(query, params);
    return Response.json({ items: rows, total, limit, offset });
  } catch (err) {
    console.error(err);
    return Response.json(
      { error: "Failed to fetch audit log" },
      { status: 500 },
    );
  }
}
