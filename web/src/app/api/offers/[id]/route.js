import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";

const VALID_TRANSITIONS = {
  draft: ["submitted", "withdrawn"],
  submitted: ["under_review", "withdrawn"],
  under_review: ["qualified", "disqualified"],
  qualified: ["awarded", "rejected"],
  awarded: [],
  withdrawn: [],
  disqualified: [],
  rejected: [],
};

export async function GET(request, { params }) {
  const session = await auth();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const rows = await sql`
      SELECT o.*, org.name as bidder_org_name, t.title as tender_title,
             t.reference_number as tender_ref, t.status as tender_status,
             t.submission_deadline
      FROM offers o
      JOIN organizations org ON o.bidder_org_id = org.id
      JOIN tenders t ON o.tender_id = t.id
      WHERE o.id = ${params.id}
    `;
    if (!rows.length)
      return Response.json({ error: "Not found" }, { status: 404 });

    const userRows =
      await sql`SELECT org_id, role FROM auth_users WHERE id = ${session.user.id}`;
    const user = userRows[0];
    const offer = rows[0];

    // Access control
    if (user.role === "bidder" && offer.bidder_org_id !== user.org_id) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const docs =
      await sql`SELECT * FROM documents WHERE entity_type = 'offer' AND entity_id = ${params.id}`;
    const items =
      await sql`SELECT * FROM offer_items WHERE offer_id = ${params.id}`;

    return Response.json({ ...offer, documents: docs, items });
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Failed to fetch offer" }, { status: 500 });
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

    const offerRows = await sql`SELECT * FROM offers WHERE id = ${params.id}`;
    if (!offerRows.length)
      return Response.json({ error: "Not found" }, { status: 404 });
    const offer = offerRows[0];

    if (user.role === "bidder" && offer.bidder_org_id !== user.org_id) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { total_price, action } = body;

    if (action) {
      const statusMap = {
        submit: "submitted",
        withdraw: "withdrawn",
        review: "under_review",
        qualify: "qualified",
        disqualify: "disqualified",
        award: "awarded",
        reject: "rejected",
      };
      const newStatus = statusMap[action];
      if (!newStatus)
        return Response.json({ error: "Invalid action" }, { status: 400 });

      const allowed = VALID_TRANSITIONS[offer.status] || [];
      if (!allowed.includes(newStatus)) {
        return Response.json(
          {
            error: `Cannot transition from '${offer.status}' to '${newStatus}'`,
          },
          { status: 422 },
        );
      }

      // Deadline check for submission
      if (newStatus === "submitted") {
        const tenderRows =
          await sql`SELECT submission_deadline, status FROM tenders WHERE id = ${offer.tender_id}`;
        const tender = tenderRows[0];
        if (
          tender.submission_deadline &&
          new Date(tender.submission_deadline) < new Date()
        ) {
          return Response.json(
            { error: "Submission deadline has passed" },
            { status: 403 },
          );
        }
        if (!["published", "submission_open"].includes(tender.status)) {
          return Response.json(
            { error: "Tender is not accepting submissions" },
            { status: 422 },
          );
        }
      }

      const updated = await sql`
        UPDATE offers SET status = ${newStatus}, 
          submitted_at = CASE WHEN ${newStatus} = 'submitted' THEN NOW() ELSE submitted_at END,
          updated_at = NOW()
        WHERE id = ${params.id} RETURNING *
      `;
      await sql`
        INSERT INTO audit_logs (user_id, action, entity_type, entity_id, old_values, new_values)
        VALUES (${session.user.id}, 'OFFER_STATUS_CHANGE', 'offer', ${params.id},
          ${JSON.stringify({ status: offer.status })}, ${JSON.stringify({ status: newStatus })})
      `;
      return Response.json(updated[0]);
    }

    if (total_price !== undefined) {
      const updated =
        await sql`UPDATE offers SET total_price = ${total_price} WHERE id = ${params.id} RETURNING *`;
      return Response.json(updated[0]);
    }

    return Response.json({ error: "Nothing to update" }, { status: 400 });
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Failed to update offer" }, { status: 500 });
  }
}
