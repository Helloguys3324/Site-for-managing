import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";

const VALID_TRANSITIONS = {
  draft: ["pending_approval", "cancelled"],
  pending_approval: ["approved", "rejected"],
  approved: ["active"],
  active: ["closed"],
  rejected: ["draft"],
};

export async function GET(request, { params }) {
  const session = await auth();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const rows = await sql`
      SELECT p.*, o.name as org_name
      FROM procurement_plans p
      JOIN organizations o ON p.org_id = o.id
      WHERE p.id = ${params.id}
    `;
    if (!rows.length)
      return Response.json({ error: "Not found" }, { status: 404 });

    const items =
      await sql`SELECT * FROM plan_items WHERE plan_id = ${params.id} ORDER BY created_at`;
    return Response.json({ ...rows[0], items });
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Failed to fetch plan" }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  const session = await auth();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const userRows =
      await sql`SELECT org_id, role FROM auth_users WHERE id = ${session.user.id}`;
    const user = userRows[0];

    const planRows =
      await sql`SELECT * FROM procurement_plans WHERE id = ${params.id}`;
    if (!planRows.length)
      return Response.json({ error: "Not found" }, { status: 404 });
    const plan = planRows[0];

    if (
      !["admin", "procurement_officer"].includes(user.role) ||
      (user.role !== "admin" && plan.org_id !== user.org_id)
    ) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { title, year, action } = body;

    // State transition
    if (action) {
      const statusMap = {
        submit: "pending_approval",
        approve: "approved",
        reject: "rejected",
        activate: "active",
        close: "closed",
        reopen: "draft",
      };
      const newStatus = statusMap[action];
      if (!newStatus)
        return Response.json({ error: "Invalid action" }, { status: 400 });
      const allowed = VALID_TRANSITIONS[plan.status] || [];
      if (!allowed.includes(newStatus)) {
        return Response.json(
          { error: `Cannot transition from ${plan.status} to ${newStatus}` },
          { status: 422 },
        );
      }

      const updated = await sql`
        UPDATE procurement_plans SET status = ${newStatus}, updated_at = NOW()
        WHERE id = ${params.id} RETURNING *
      `;
      await sql`
        INSERT INTO audit_logs (user_id, action, entity_type, entity_id, old_values, new_values)
        VALUES (${session.user.id}, 'PLAN_STATUS_CHANGE', 'plan', ${params.id},
          ${JSON.stringify({ status: plan.status })}, ${JSON.stringify({ status: newStatus })})
      `;
      return Response.json(updated[0]);
    }

    // Field updates
    const setClauses = [];
    const vals = [];
    if (title) {
      vals.push(title);
      setClauses.push(`title = $${vals.length}`);
    }
    if (year) {
      vals.push(year);
      setClauses.push(`year = $${vals.length}`);
    }
    setClauses.push(`updated_at = NOW()`);
    vals.push(params.id);

    const updated = await sql(
      `UPDATE procurement_plans SET ${setClauses.join(", ")} WHERE id = $${vals.length} RETURNING *`,
      vals,
    );
    return Response.json(updated[0]);
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Failed to update plan" }, { status: 500 });
  }
}
