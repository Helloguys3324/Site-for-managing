import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";
import { notifyUsers } from "@/app/api/utils/notifications";
import { getTender, isMTenderEnabled } from "@/lib/mtender/repository.js";

const VALID_TRANSITIONS = {
  draft: ["published", "cancelled"],
  published: ["submission_open", "cancelled"],
  submission_open: ["submission_closed", "cancelled"],
  submission_closed: ["under_evaluation", "cancelled"],
  under_evaluation: ["awarded", "cancelled"],
  awarded: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export async function GET(request, { params }) {
  try {
    // ── MTender mode: fetch by OCID ────────────────────────────────────
    if (isMTenderEnabled()) {
      const tender = await getTender(params.id);
      if (tender) {
        return Response.json({
          ...tender,
          criteria: Array.isArray(tender.criteria) ? tender.criteria : [],
        });
      }
      return Response.json({ error: "Tender not found in MTender" }, { status: 404 });
    }

    // ── Original DB mode ───────────────────────────────────────────────
    const session = await auth();
    if (!session)
      return Response.json({ error: "Unauthorized" }, { status: 401 });

    const rows = await sql`
      SELECT t.*, o.name as org_name
      FROM tenders t
      JOIN organizations o ON t.org_id = o.id
      WHERE t.id = ${params.id}
    `;
    if (!rows.length)
      return Response.json({ error: "Not found" }, { status: 404 });

    const [lots, criteria, docs] = await Promise.all([
      sql`SELECT * FROM tender_lots WHERE tender_id = ${params.id} ORDER BY created_at`,
      sql`SELECT * FROM evaluation_criteria WHERE tender_id = ${params.id} ORDER BY created_at`,
      sql`SELECT * FROM documents WHERE entity_type = 'tender' AND entity_id = ${params.id} ORDER BY created_at`,
    ]);

    return Response.json({ ...rows[0], lots, criteria, documents: docs });
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Failed to fetch tender" }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  const session = await auth();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  if (isMTenderEnabled()) {
    return Response.json(
      { error: "MTender tenders are read-only in this app" },
      { status: 405 },
    );
  }

  try {
    const userRows =
      await sql`SELECT org_id, role FROM auth_users WHERE id = ${session.user.id}`;
    const user = userRows[0];

    const tenderRows = await sql`SELECT * FROM tenders WHERE id = ${params.id}`;
    if (!tenderRows.length)
      return Response.json({ error: "Not found" }, { status: 404 });
    const tender = tenderRows[0];

    if (!["admin", "procurement_officer"].includes(user.role)) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { title, description, estimated_value, submission_deadline, action } =
      body;

    if (action) {
      const statusMap = {
        publish: "published",
        open_submissions: "submission_open",
        close_submissions: "submission_closed",
        start_evaluation: "under_evaluation",
        award: "awarded",
        complete: "completed",
        cancel: "cancelled",
      };
      const newStatus = statusMap[action];
      if (!newStatus)
        return Response.json({ error: "Invalid action" }, { status: 400 });

      const allowed = VALID_TRANSITIONS[tender.status] || [];
      if (!allowed.includes(newStatus)) {
        return Response.json(
          {
            error: `Cannot transition from '${tender.status}' to '${newStatus}'`,
          },
          { status: 422 },
        );
      }

      // Guard: cannot publish without lots and criteria
      if (newStatus === "published") {
        const [lotsCount, criteriaCount] = await Promise.all([
          sql`SELECT COUNT(*) as cnt FROM tender_lots WHERE tender_id = ${params.id}`,
          sql`SELECT COUNT(*) as cnt FROM evaluation_criteria WHERE tender_id = ${params.id}`,
        ]);
        if (parseInt(lotsCount[0].cnt) < 1) {
          return Response.json(
            { error: "At least 1 lot is required before publishing" },
            { status: 422 },
          );
        }
        if (parseInt(criteriaCount[0].cnt) < 1) {
          return Response.json(
            {
              error:
                "At least 1 evaluation criterion is required before publishing",
            },
            { status: 422 },
          );
        }
        const weightSum =
          await sql`SELECT COALESCE(SUM(weight),0) as total FROM evaluation_criteria WHERE tender_id = ${params.id}`;
        if (Math.abs(parseFloat(weightSum[0].total) - 100) > 0.01) {
          return Response.json(
            { error: "Evaluation criteria weights must sum to 100%" },
            { status: 422 },
          );
        }
      }

      const updated = await sql`
        UPDATE tenders SET status = ${newStatus}, updated_at = NOW()
        WHERE id = ${params.id} RETURNING *
      `;
      await sql`
        INSERT INTO audit_logs (user_id, action, entity_type, entity_id, old_values, new_values)
        VALUES (${session.user.id}, 'TENDER_STATUS_CHANGE', 'tender', ${params.id},
          ${JSON.stringify({ status: tender.status })}, ${JSON.stringify({ status: newStatus })})
      `;

      // Trigger notifications based on new status
      try {
        if (newStatus === "published") {
          const bidders = await sql`SELECT id FROM auth_users WHERE role = 'bidder'`;
          const bidderIds = bidders.map((b) => b.id);
          await notifyUsers(
            bidderIds,
            "New Tender Published",
            `A new tender "${tender.title}" has been published. Check it out and submit your offers before the deadline.`,
            "tender",
            params.id
          );
        } else if (newStatus === "awarded") {
          const bidders = await sql`
            SELECT DISTINCT a.id 
            FROM auth_users a 
            JOIN offers o ON a.org_id = o.bidder_org_id 
            WHERE o.tender_id = ${params.id} AND o.status != 'draft'
          `;
          const bidderIds = bidders.map((b) => b.id);
          await notifyUsers(
            bidderIds,
            "Tender Awarded",
            `The tender "${tender.title}" has been awarded. Thank you for your participation.`,
            "tender",
            params.id
          );
        }
      } catch (notifErr) {
        console.error("Failed to send notifications:", notifErr);
      }

      return Response.json(updated[0]);
    }

    const setClauses = [];
    const vals = [];
    if (title) {
      vals.push(title);
      setClauses.push(`title = $${vals.length}`);
    }
    if (description !== undefined) {
      vals.push(description);
      setClauses.push(`description = $${vals.length}`);
    }
    if (estimated_value) {
      vals.push(estimated_value);
      setClauses.push(`estimated_value = $${vals.length}`);
    }
    if (submission_deadline) {
      vals.push(submission_deadline);
      setClauses.push(`submission_deadline = $${vals.length}`);
    }
    if (!setClauses.length)
      return Response.json({ error: "Nothing to update" }, { status: 400 });
    setClauses.push(`updated_at = NOW()`);
    vals.push(params.id);

    const updated = await sql(
      `UPDATE tenders SET ${setClauses.join(", ")} WHERE id = $${vals.length} RETURNING *`,
      vals,
    );
    return Response.json(updated[0]);
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Failed to update tender" }, { status: 500 });
  }
}
