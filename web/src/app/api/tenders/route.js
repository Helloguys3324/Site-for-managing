import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";
import { listTenders, isMTenderEnabled } from "@/lib/mtender/repository.js";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const search = searchParams.get("search");
    const offset = searchParams.get("offset");
    const category = searchParams.get("category");
    const procurement_method = searchParams.get("procurement_method");
    const cpv_code = searchParams.get("cpv_code");
    const date_from = searchParams.get("date_from");
    const date_to = searchParams.get("date_to");
    const min_value = searchParams.get("min_value");
    const max_value = searchParams.get("max_value");
    const limitRaw = Number(searchParams.get("limit"));
    const limit =
      Number.isFinite(limitRaw) && limitRaw > 0
        ? Math.min(limitRaw, 500)
        : undefined;

    // ── MTender mode: proxy through the live OCDS API ──────────────────
    if (isMTenderEnabled()) {
      const result = await listTenders({
        status,
        search,
        offset,
        category,
        procurement_method,
        cpv_code,
        date_from,
        date_to,
        min_value,
        max_value,
        limit,
      });
      return Response.json({
        items: result.items,
        total: result.total,
        offset: result.offset,
        source: "mtender",
      });
    }

    // ── Original DB mode ───────────────────────────────────────────────
    const session = await auth();
    let query = `
      SELECT t.*, o.name as org_name 
      FROM tenders t
      JOIN organizations o ON t.org_id = o.id
      WHERE 1=1
    `;
    const params = [];

    // Bidders only see published/open tenders (not drafts from other orgs)
    if (session) {
      const userRows =
        await sql`SELECT role, org_id FROM auth_users WHERE id = ${session.user.id}`;
      const user = userRows[0];
      if (user?.role === "bidder" || user?.role === "viewer") {
        if (!status) {
          params.push("draft");
          query += ` AND t.status != $${params.length}`;
        }
      }
    }

    if (status) {
      params.push(status);
      query += ` AND t.status = $${params.length}`;
    }

    if (search) {
      params.push(`%${search}%`);
      query += ` AND (t.title ILIKE $${params.length} OR t.description ILIKE $${params.length})`;
    }

    query += ` ORDER BY t.created_at DESC`;

    const tenders = await sql(query, params);
    return Response.json({ items: tenders, total: tenders.length, source: "db" });
  } catch (err) {
    console.error("GET /api/tenders error:", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const session = await auth();
    if (!session || !session.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const userRows =
      await sql`SELECT org_id, role FROM auth_users WHERE id = ${userId}`;
    const user = userRows[0];

    if (!["admin", "procurement_officer"].includes(user.role)) {
      return Response.json(
        { error: "Forbidden: Insufficient permissions" },
        { status: 403 },
      );
    }

    const body = await request.json();
    const {
      title,
      description,
      estimated_value,
      estimatedValue,
      submission_deadline,
      submissionDeadline,
    } = body;
    const finalValue = estimated_value || estimatedValue;
    const finalDeadline = submission_deadline || submissionDeadline;

    if (!title || !finalValue) {
      return Response.json(
        { error: "Missing required fields: title, estimated_value" },
        { status: 400 },
      );
    }

    // Generate reference number
    const year = new Date().getFullYear();
    const seqResult =
      await sql`SELECT count(*) as count FROM tenders WHERE org_id = ${user.org_id} AND EXTRACT(YEAR FROM created_at) = ${year}`;
    const seq = parseInt(seqResult[0].count) + 1;
    const refNumber = `TND-${user.org_id.substring(0, 4).toUpperCase()}-${year}-${seq.toString().padStart(5, "0")}`;

    const tenderResult = await sql`
      INSERT INTO tenders (org_id, title, description, estimated_value, submission_deadline, status, reference_number)
      VALUES (${user.org_id}, ${title}, ${description || null}, ${finalValue}, ${finalDeadline || null}, 'draft', ${refNumber})
      RETURNING *
    `;

    await sql`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, new_values)
      VALUES (${userId}, 'TENDER_CREATE', 'tender', ${tenderResult[0].id}, ${JSON.stringify({ title, estimated_value: finalValue, reference_number: refNumber })})
    `;

    return Response.json(tenderResult[0], { status: 201 });
  } catch (err) {
    console.error("POST /api/tenders error:", err);
    return Response.json(
      { error: "Internal Server Error", message: err.message },
      { status: 500 },
    );
  }
}
