import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";
import { getTender, isMTenderEnabled } from "@/lib/mtender/repository.js";

export async function GET(request, { params }) {
  try {
    if (isMTenderEnabled()) {
      const tender = await getTender(params.id);
      if (!tender) {
        return Response.json({ error: "Tender not found" }, { status: 404 });
      }
      return Response.json({ items: tender.lots || [] });
    }

    const session = await auth();
    if (!session)
      return Response.json({ error: "Unauthorized" }, { status: 401 });

    const rows =
      await sql`SELECT * FROM tender_lots WHERE tender_id = ${params.id} ORDER BY created_at`;
    return Response.json({ items: rows });
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Failed to fetch lots" }, { status: 500 });
  }
}

export async function POST(request, { params }) {
  if (isMTenderEnabled()) {
    return Response.json(
      { error: "MTender tenders are read-only in this app" },
      { status: 405 },
    );
  }

  const session = await auth();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const userRows =
      await sql`SELECT role FROM auth_users WHERE id = ${session.user.id}`;
    if (!["admin", "procurement_officer"].includes(userRows[0]?.role)) {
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
  if (isMTenderEnabled()) {
    return Response.json(
      { error: "MTender tenders are read-only in this app" },
      { status: 405 },
    );
  }

  const session = await auth();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const lotId = searchParams.get("lot_id");
  if (!lotId)
    return Response.json({ error: "lot_id required" }, { status: 400 });

  await sql`DELETE FROM tender_lots WHERE id = ${lotId} AND tender_id = ${params.id}`;
  return Response.json({ success: true });
}
