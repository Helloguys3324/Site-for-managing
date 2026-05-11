import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";
import {
  isMTenderEnabled,
  searchTenders as searchMtenderTenders,
} from "@/lib/mtender/repository.js";

export async function GET(request) {
  const session = await auth();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") || "";
  const type = searchParams.get("type") || "all";

  if (!q.trim()) return Response.json({ results: [] });

  try {
    const pattern = `%${q}%`;
    const results = [];

    // Search tenders
    if (type === "all" || type === "tenders") {
      if (isMTenderEnabled()) {
        const mtenderResults = await searchMtenderTenders(q);
        results.push(...mtenderResults.results);
      } else {
        const tenders = await sql(
          `SELECT 'tender' as type, t.id, t.title, t.status, t.reference_number,
                  t.estimated_value, t.submission_deadline, o.name as org_name
           FROM tenders t
           JOIN organizations o ON t.org_id = o.id
           WHERE t.title ILIKE $1 OR t.description ILIKE $1
           ORDER BY t.created_at DESC LIMIT 10`,
          [pattern],
        );
        results.push(...tenders);
      }
    }

    // Search plans
    if (type === "all" || type === "plans") {
      const plans = await sql(
        `SELECT 'plan' as type, p.id, p.title, p.status, '' as reference_number,
                p.total_estimated_value as estimated_value, NULL as submission_deadline, o.name as org_name
         FROM procurement_plans p
         JOIN organizations o ON p.org_id = o.id
         WHERE p.title ILIKE $1
         ORDER BY p.created_at DESC LIMIT 10`,
        [pattern],
      );
      results.push(...plans);
    }

    // Search contracts
    if (type === "all" || type === "contracts") {
      const contracts = await sql(
        `SELECT 'contract' as type, c.id, t.title, c.status, c.reference_number,
                c.value as estimated_value, c.end_date as submission_deadline, org.name as org_name
         FROM contracts c
         JOIN tenders t ON c.tender_id = t.id
         JOIN offers o ON c.offer_id = o.id
         JOIN organizations org ON o.bidder_org_id = org.id
         WHERE t.title ILIKE $1 OR c.reference_number ILIKE $1
         ORDER BY c.created_at DESC LIMIT 10`,
        [pattern],
      );
      results.push(...contracts);
    }

    return Response.json({ results, query: q, total: results.length });
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Search failed" }, { status: 500 });
  }
}
