import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";

export async function GET(request, { params }) {
  const session = await auth();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const rows =
      await sql`SELECT * FROM plan_items WHERE plan_id = ${params.id} ORDER BY created_at`;
    return Response.json({ items: rows });
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Failed to fetch items" }, { status: 500 });
  }
}

export async function POST(request, { params }) {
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
    const { title, cpv_code, estimated_value } = body;
    if (!title || !cpv_code || !estimated_value) {
      return Response.json(
        { error: "title, cpv_code, estimated_value required" },
        { status: 400 },
      );
    }

    const rows = await sql`
      INSERT INTO plan_items (plan_id, title, cpv_code, estimated_value)
      VALUES (${params.id}, ${title}, ${cpv_code}, ${estimated_value})
      RETURNING *
    `;

    // Recalculate plan total
    await sql`
      UPDATE procurement_plans
      SET total_estimated_value = (SELECT COALESCE(SUM(estimated_value),0) FROM plan_items WHERE plan_id = ${params.id}),
          updated_at = NOW()
      WHERE id = ${params.id}
    `;

    await sql`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, new_values)
      VALUES (${session.user.id}, 'PLAN_ITEM_ADD', 'plan_item', ${rows[0].id}, ${JSON.stringify({ title, cpv_code, estimated_value })})
    `;

    return Response.json(rows[0], { status: 201 });
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Failed to create item" }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const session = await auth();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { searchParams } = new URL(request.url);
    const itemId = searchParams.get("item_id");
    if (!itemId)
      return Response.json({ error: "item_id required" }, { status: 400 });

    await sql`DELETE FROM plan_items WHERE id = ${itemId} AND plan_id = ${params.id}`;

    await sql`
      UPDATE procurement_plans
      SET total_estimated_value = (SELECT COALESCE(SUM(estimated_value),0) FROM plan_items WHERE plan_id = ${params.id}),
          updated_at = NOW()
      WHERE id = ${params.id}
    `;

    return Response.json({ success: true });
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Failed to delete item" }, { status: 500 });
  }
}
