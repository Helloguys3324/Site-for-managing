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
  const criteriaId = searchParams.get("criteria_id");
  if (!criteriaId)
    return Response.json({ error: "criteria_id required" }, { status: 400 });

  await sql`DELETE FROM evaluation_criteria WHERE id = ${criteriaId} AND tender_id = ${params.id}`;
  return Response.json({ success: true });
}
