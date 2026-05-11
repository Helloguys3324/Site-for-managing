import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";

export async function GET(request) {
  const session = await auth();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const tender_id = searchParams.get("tender_id");
  const status = searchParams.get("status");

  try {
    const userRows =
      await sql`SELECT org_id, role FROM auth_users WHERE id = ${session.user.id}`;
    const user = userRows[0];

    let query = `
      SELECT o.*, org.name as bidder_org_name, t.title as tender_title, t.reference_number as tender_ref
      FROM offers o
      JOIN organizations org ON o.bidder_org_id = org.id
      JOIN tenders t ON o.tender_id = t.id
      WHERE 1=1
    `;
    const params = [];

    if (user.role === "bidder") {
      params.push(user.org_id);
      query += ` AND o.bidder_org_id = $${params.length}`;
    } else if (
      ![
        "admin",
        "auditor",
        "procurement_officer",
        "evaluator",
        "contract_manager",
      ].includes(user.role)
    ) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    if (tender_id) {
      params.push(tender_id);
      query += ` AND o.tender_id = $${params.length}`;
    }
    if (status) {
      params.push(status);
      query += ` AND o.status = $${params.length}`;
    }
    query += " ORDER BY o.created_at DESC";

    const rows = await sql(query, params);
    return Response.json({ items: rows });
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Failed to fetch offers" }, { status: 500 });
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
    if (!["admin", "bidder"].includes(user.role)) {
      return Response.json(
        { error: "Only bidders can create offers" },
        { status: 403 },
      );
    }

    const body = await request.json();
    const { tender_id, total_price } = body;
    if (!tender_id)
      return Response.json({ error: "tender_id required" }, { status: 400 });

    // Check tender is open for submission
    const tenderRows = await sql`SELECT * FROM tenders WHERE id = ${tender_id}`;
    if (!tenderRows.length)
      return Response.json({ error: "Tender not found" }, { status: 404 });
    if (!["published", "submission_open"].includes(tenderRows[0].status)) {
      return Response.json(
        { error: "Tender is not accepting submissions" },
        { status: 422 },
      );
    }

    // Check no duplicate
    const existing =
      await sql`SELECT id FROM offers WHERE tender_id = ${tender_id} AND bidder_org_id = ${user.org_id}`;
    if (existing.length)
      return Response.json(
        { error: "You already have an offer for this tender" },
        { status: 409 },
      );

    // Generate reference
    const year = new Date().getFullYear();
    const countRows =
      await sql`SELECT COUNT(*) as cnt FROM offers WHERE EXTRACT(year FROM created_at) = ${year}`;
    const seq = String(parseInt(countRows[0].cnt) + 1).padStart(5, "0");
    const reference_number = `OFR-${year}-${seq}`;

    const rows = await sql`
      INSERT INTO offers (tender_id, bidder_org_id, status, total_price, reference_number)
      VALUES (${tender_id}, ${user.org_id}, 'draft', ${total_price || null}, ${reference_number})
      RETURNING *
    `;

    await sql`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, new_values)
      VALUES (${session.user.id}, 'OFFER_CREATE', 'offer', ${rows[0].id}, ${JSON.stringify({ tender_id, reference_number })})
    `;

    return Response.json(rows[0], { status: 201 });
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Failed to create offer" }, { status: 500 });
  }
}
