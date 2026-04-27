import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";

export async function POST(request, { params }) {
  const session = await auth();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const userRows =
      await sql`SELECT role FROM auth_users WHERE id = ${session.user.id}`;
    if (
      !["admin", "procurement_officer", "contract_manager"].includes(
        userRows[0]?.role,
      )
    ) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { title, description, due_date, milestone_value } = body;
    if (!title)
      return Response.json({ error: "title required" }, { status: 400 });

    const rows = await sql`
      INSERT INTO contract_milestones (contract_id, title, description, due_date, milestone_value, status)
      VALUES (${params.id}, ${title}, ${description || null}, ${due_date || null}, ${milestone_value || null}, 'pending')
      RETURNING *
    `;
    return Response.json(rows[0], { status: 201 });
  } catch (err) {
    console.error(err);
    return Response.json(
      { error: "Failed to create milestone" },
      { status: 500 },
    );
  }
}

export async function PATCH(request, { params }) {
  const session = await auth();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { searchParams } = new URL(request.url);
    const milestoneId = searchParams.get("milestone_id");
    if (!milestoneId)
      return Response.json({ error: "milestone_id required" }, { status: 400 });

    const body = await request.json();
    const { status, completion_date } = body;

    const rows = await sql`
      UPDATE contract_milestones
      SET status = COALESCE(${status || null}, status),
          completion_date = COALESCE(${completion_date || null}::timestamptz, completion_date)
      WHERE id = ${milestoneId} AND contract_id = ${params.id}
      RETURNING *
    `;
    return Response.json(rows[0]);
  } catch (err) {
    console.error(err);
    return Response.json(
      { error: "Failed to update milestone" },
      { status: 500 },
    );
  }
}
