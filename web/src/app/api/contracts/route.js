import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";

export async function GET(request) {
  const session = await auth();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");

  try {
    const userRows =
      await sql`SELECT org_id, role FROM auth_users WHERE id = ${session.user.id}`;
    const user = userRows[0];

    let query = `
      SELECT c.*, t.title as tender_title, t.reference_number as tender_ref,
             o.reference_number as offer_ref, org.name as supplier_name
      FROM contracts c
      JOIN tenders t ON c.tender_id = t.id
      JOIN offers o ON c.offer_id = o.id
      JOIN organizations org ON o.bidder_org_id = org.id
      WHERE 1=1
    `;
    const params = [];

    if (user.role === "bidder") {
      params.push(user.org_id);
      query += ` AND o.bidder_org_id = $${params.length}`;
    } else if (
      !["admin", "auditor", "procurement_officer", "contract_manager"].includes(
        user.role,
      )
    ) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    if (status) {
      params.push(status);
      query += ` AND c.status = $${params.length}`;
    }
    query += " ORDER BY c.created_at DESC";

    const rows = await sql(query, params);
    return Response.json({ items: rows });
  } catch (err) {
    console.error(err);
    return Response.json(
      { error: "Failed to fetch contracts" },
      { status: 500 },
    );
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
    if (
      !["admin", "procurement_officer", "contract_manager"].includes(user.role)
    ) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { tender_id, offer_id, value, start_date, end_date } = body;
    if (!tender_id || !offer_id || !value) {
      return Response.json(
        { error: "tender_id, offer_id, value required" },
        { status: 400 },
      );
    }

    // Generate reference
    const year = new Date().getFullYear();
    const countRows =
      await sql`SELECT COUNT(*) as cnt FROM contracts WHERE EXTRACT(year FROM created_at) = ${year}`;
    const seq = String(parseInt(countRows[0].cnt) + 1).padStart(5, "0");
    const reference_number = `CTR-${year}-${seq}`;

    const rows = await sql`
      INSERT INTO contracts (tender_id, offer_id, value, status, start_date, end_date, reference_number)
      VALUES (${tender_id}, ${offer_id}, ${value}, 'draft', ${start_date || null}, ${end_date || null}, ${reference_number})
      RETURNING *
    `;

    await sql`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, new_values)
      VALUES (${session.user.id}, 'CONTRACT_CREATE', 'contract', ${rows[0].id},
        ${JSON.stringify({ tender_id, offer_id, value, reference_number })})
    `;

    return Response.json(rows[0], { status: 201 });
  } catch (err) {
    console.error(err);
    return Response.json(
      { error: "Failed to create contract" },
      { status: 500 },
    );
  }
}
