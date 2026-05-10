import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";

const VALID_TRANSITIONS = {
  draft: ["signed"],
  signed: ["active"],
  active: ["completed", "suspended"],
  suspended: ["active", "terminated"],
  completed: [],
  terminated: [],
};

export async function GET(request, { params }) {
  const session = await auth();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const rows = await sql`
      SELECT c.*, t.title as tender_title, t.reference_number as tender_ref,
             o.reference_number as offer_ref, org.name as supplier_name
      FROM contracts c
      JOIN tenders t ON c.tender_id = t.id
      JOIN offers o ON c.offer_id = o.id
      JOIN organizations org ON o.bidder_org_id = org.id
      WHERE c.id = ${params.id}
    `;
    if (!rows.length)
      return Response.json({ error: "Not found" }, { status: 404 });

    const [milestones, docs] = await Promise.all([
      sql`SELECT * FROM contract_milestones WHERE contract_id = ${params.id} ORDER BY due_date NULLS LAST`,
      sql`SELECT * FROM documents WHERE entity_type = 'contract' AND entity_id = ${params.id}`,
    ]);

    return Response.json({ ...rows[0], milestones, documents: docs });
  } catch (err) {
    console.error(err);
    return Response.json(
      { error: "Failed to fetch contract" },
      { status: 500 },
    );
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

    const contractRows =
      await sql`SELECT * FROM contracts WHERE id = ${params.id}`;
    if (!contractRows.length)
      return Response.json({ error: "Not found" }, { status: 404 });
    const contract = contractRows[0];

    const tenderRows = await sql`SELECT org_id FROM tenders WHERE id = ${contract.tender_id}`;
    const tender = tenderRows[0];

    if (
      !["admin", "procurement_officer", "contract_manager"].includes(user.role) ||
      (user.role !== "admin" && tender?.org_id !== user.org_id)
    ) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { action, value, start_date, end_date } = body;

    if (action) {
      const statusMap = {
        sign: "signed",
        activate: "active",
        complete: "completed",
        suspend: "suspended",
        terminate: "terminated",
        resume: "active",
      };
      const newStatus = statusMap[action];
      if (!newStatus)
        return Response.json({ error: "Invalid action" }, { status: 400 });

      const allowed = VALID_TRANSITIONS[contract.status] || [];
      if (!allowed.includes(newStatus)) {
        return Response.json(
          {
            error: `Cannot transition from '${contract.status}' to '${newStatus}'`,
          },
          { status: 422 },
        );
      }

      const updated = await sql`
        UPDATE contracts SET status = ${newStatus},
          sign_date = CASE WHEN ${newStatus} = 'signed' THEN NOW() ELSE sign_date END
        WHERE id = ${params.id} RETURNING *
      `;
      await sql`
        INSERT INTO audit_logs (user_id, action, entity_type, entity_id, old_values, new_values)
        VALUES (${session.user.id}, 'CONTRACT_STATUS_CHANGE', 'contract', ${params.id},
          ${JSON.stringify({ status: contract.status })}, ${JSON.stringify({ status: newStatus })})
      `;
      return Response.json(updated[0]);
    }

    const setClauses = [];
    const vals = [];
    if (value) {
      vals.push(value);
      setClauses.push(`value = $${vals.length}`);
    }
    if (start_date) {
      vals.push(start_date);
      setClauses.push(`start_date = $${vals.length}`);
    }
    if (end_date) {
      vals.push(end_date);
      setClauses.push(`end_date = $${vals.length}`);
    }
    if (!setClauses.length)
      return Response.json({ error: "Nothing to update" }, { status: 400 });
    vals.push(params.id);

    const updated = await sql(
      `UPDATE contracts SET ${setClauses.join(", ")} WHERE id = $${vals.length} RETURNING *`,
      vals,
    );
    return Response.json(updated[0]);
  } catch (err) {
    console.error(err);
    return Response.json(
      { error: "Failed to update contract" },
      { status: 500 },
    );
  }
}
