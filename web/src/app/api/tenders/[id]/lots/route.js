import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";

export async function POST(request, { params }) {
  const session = await auth();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const userRows =
      await sql`SELECT org_id, role FROM auth_users WHERE id = ${session.user.id}`;
    const user = userRows[0];

    const tenderRows = await sql`SELECT org_id FROM tenders WHERE id = ${params.id}`;
    const tender = tenderRows[0];
    if (!tender) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    if (
      !["admin", "procurement_officer"].includes(user?.role) ||
      (user.role !== "admin" && tender.org_id !== user.org_id)
    ) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { title, description, value } = body;
    if (!title)
      return Response.json({ error: "title required" }, { status: 400 });

    const rows = await sql`
      INSERT INTO tender_lots (tender_id, title, description, value)
      VALUES (${params.id}, ${title}, ${description || null}, ${value || null})
      RETURNING *
    `;
    return Response.json(rows[0], { status: 201 });
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Failed to create lot" }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const session = await auth();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  const userRows =
    await sql`SELECT org_id, role FROM auth_users WHERE id = ${session.user.id}`;
  const user = userRows[0];

  const tenderRows = await sql`SELECT org_id FROM tenders WHERE id = ${params.id}`;
  const tender = tenderRows[0];
  if (!tender) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  if (
    !["admin", "procurement_officer"].includes(user?.role) ||
    (user.role !== "admin" && tender.org_id !== user.org_id)
  ) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const lotId = searchParams.get("lot_id");
  if (!lotId)
    return Response.json({ error: "lot_id required" }, { status: 400 });

  await sql`DELETE FROM tender_lots WHERE id = ${lotId} AND tender_id = ${params.id}`;
  return Response.json({ success: true });
}
