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
      return Response.json({ items: tender.criteria || [] });
    }

    const session = await auth();
    if (!session)
      return Response.json({ error: "Unauthorized" }, { status: 401 });

    const rows =
      await sql`SELECT * FROM evaluation_criteria WHERE tender_id = ${params.id} ORDER BY created_at`;
    return Response.json({ items: rows });
  } catch (err) {
    console.error(err);
    return Response.json(
      { error: "Failed to fetch evaluation criteria" },
      { status: 500 },
    );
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
    const { title, weight, type, max_score } = body;
    if (!title || !weight || !type)
      return Response.json(
        { error: "title, weight, type required" },
        { status: 400 },
      );
    if (!["price", "quality"].includes(type))
      return Response.json(
        { error: "type must be price or quality" },
        { status: 400 },
      );

    // Check existing weights
    const existing =
      await sql`SELECT COALESCE(SUM(weight),0) as total FROM evaluation_criteria WHERE tender_id = ${params.id}`;
    if (parseFloat(existing[0].total) + parseFloat(weight) > 100.01) {
      return Response.json(
        {
          error: `Weight would exceed 100%. Currently at ${existing[0].total}%`,
        },
        { status: 422 },
      );
    }

    const rows = await sql`
      INSERT INTO evaluation_criteria (tender_id, title, weight, type, max_score)
      VALUES (${params.id}, ${title}, ${weight}, ${type}, ${max_score || 100})
      RETURNING *
    `;
    return Response.json(rows[0], { status: 201 });
  } catch (err) {
    console.error(err);
    return Response.json(
      { error: "Failed to create criterion" },
      { status: 500 },
    );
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
  const criteriaId = searchParams.get("criteria_id");
  if (!criteriaId)
    return Response.json({ error: "criteria_id required" }, { status: 400 });

  await sql`DELETE FROM evaluation_criteria WHERE id = ${criteriaId} AND tender_id = ${params.id}`;
  return Response.json({ success: true });
}
