import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";
import { calculateWsmScoreWasm, detectAbnormallyLowWasm, calculateWsmScoresBatchWasm } from "@/lib/wasm/evaluation_engine.js";

import { rankOffersWasm } from "@/lib/wasm/evaluation_engine.js";

// Fisher-Yates shuffle seeded by evaluator_id — blind evaluation protocol (§5.4)
// Deterministic per evaluator: same evaluator always sees same shuffled order
function seededShuffle(arr, seed) {
  const result = [...arr];
  let s = [...(seed || "default")].reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const rng = () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 4294967295;
  };
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export async function GET(request) {
  const session = await auth();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const tender_id = searchParams.get("tender_id");
  if (!tender_id)
    return Response.json({ error: "tender_id required" }, { status: 400 });

  try {
    const userRows =
      await sql`SELECT org_id, role FROM auth_users WHERE id = ${session.user.id}`;
    const user = userRows[0];
    if (
      !["admin", "procurement_officer", "evaluator", "auditor"].includes(
        user.role,
      )
    ) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    // Check tender org_id for non-admins
    const tenderRows = await sql`SELECT org_id FROM tenders WHERE id = ${tender_id}`;
    if (!tenderRows.length) {
      return Response.json({ error: "Tender not found" }, { status: 404 });
    }
    const tender = tenderRows[0];
    if (user.role !== "admin" && user.role !== "auditor" && tender.org_id !== user.org_id) {
       return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const criteria =
      await sql`SELECT * FROM evaluation_criteria WHERE tender_id = ${tender_id} ORDER BY created_at`;
    const offers = await sql`
      SELECT o.*, org.name as bidder_org_name
      FROM offers o
      JOIN organizations org ON o.bidder_org_id = org.id
      WHERE o.tender_id = ${tender_id} AND o.status NOT IN ('draft','withdrawn')
      ORDER BY o.submitted_at
    `;
    const scores = await sql`
      SELECT es.*, ec.title as criteria_title, ec.weight, ec.max_score, au.email as evaluator_email
      FROM evaluation_scores es
      JOIN evaluation_criteria ec ON es.criteria_id = ec.id
      JOIN auth_users au ON es.evaluator_id = au.id
      WHERE ec.tender_id = ${tender_id}
    `;

    // Anomaly detection on prices (before shuffling)
    const offersWithPrices = offers.filter(o => parseFloat(o.total_price) > 0);
    const prices = offersWithPrices.map(o => parseFloat(o.total_price));
    const anomalyIndices = await detectAbnormallyLowWasm(prices);
    const anomalousOfferIds = new Set(
      anomalyIndices
        .map(i => offersWithPrices[i]?.id)
        .filter(Boolean)
    );

    // Compute WSM per offer
    // Create O(1) lookup for scores
    const scoresByOfferId = {};
    for (const score of scores) {
      if (!scoresByOfferId[score.offer_id]) scoresByOfferId[score.offer_id] = [];
      scoresByOfferId[score.offer_id].push(score);
    }

    const offersWithScores = [];
    const allScoresBatch = [];

    for (const offer of offers) {
      const offerScores = scoresByOfferId[offer.id] || [];
      if (offerScores.length > 0) {
        offersWithScores.push(offer);
        allScoresBatch.push(offerScores);
      }
    }

    // Process all scores in one WASM call
    const batchResults = allScoresBatch.length > 0 ? await calculateWsmScoresBatchWasm(allScoresBatch) : [];

    // Map results back to offers
    let batchIndex = 0;
    const evaluated = offers.map(offer => {
      const offerScores = scoresByOfferId[offer.id] || [];
      const hasScores = offerScores.length > 0;
      return {
        ...offer,
        scores: offerScores,
        total_score: hasScores ? batchResults[batchIndex++] : null,
        is_abnormally_low: anomalousOfferIds.has(offer.id),
      };
    });

    // Blind evaluation: shuffle offers per evaluator so they cannot be influenced by order
    const evaluatorId = session.user.id;
    const shuffledOffers =
      user.role === "evaluator"
        ? seededShuffle(evaluated, evaluatorId)
        : evaluated;

    // Ranking (only scored offers)
    const fullyScored = evaluated.filter((o) => o.total_score !== null);
    const ranked = await rankOffersWasm(fullyScored);

    return Response.json({
      criteria,
      offers: shuffledOffers,
      ranking: ranked.map((o, i) => ({ ...o, rank: i + 1 })),
      anomaly_count: anomalousOfferIds.size,
    });
  } catch (err) {
    console.error(err);
    return Response.json(
      { error: "Failed to fetch evaluation" },
      { status: 500 },
    );
  }
}

export async function POST(request) {
  const session = await auth();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const userRows =
      await sql`SELECT role, org_id FROM auth_users WHERE id = ${session.user.id}`;
    const user = userRows[0];
    if (!["admin", "evaluator", "procurement_officer"].includes(user.role)) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { offer_id, criteria_id, score } = body;
    if (!offer_id || !criteria_id || typeof score !== "number" || isNaN(score)) {
      return Response.json(
        { error: "offer_id, criteria_id, and a valid score are required" },
        { status: 400 },
      );
    }

    // Upsert score
    // Check tender org_id for non-admins
    const offerRows = await sql`SELECT tender_id FROM offers WHERE id = ${offer_id}`;
    if (!offerRows.length) {
      return Response.json({ error: "Offer not found" }, { status: 404 });
    }
    const tenderRows = await sql`SELECT org_id FROM tenders WHERE id = ${offerRows[0].tender_id}`;
    if (tenderRows.length && user.role !== "admin" && tenderRows[0].org_id !== user.org_id) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    // Upsert score
    const rows = await sql`
      INSERT INTO evaluation_scores (offer_id, criteria_id, evaluator_id, score)
      VALUES (${offer_id}, ${criteria_id}, ${session.user.id}, ${score})
      ON CONFLICT (offer_id, criteria_id, evaluator_id)
      DO UPDATE SET score = EXCLUDED.score
      RETURNING *
    `;

    await sql`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, new_values)
      VALUES (${session.user.id}, 'EVALUATION_SCORE', 'evaluation_score', ${rows[0].id},
        ${JSON.stringify({ offer_id, criteria_id, score })})
    `;

    return Response.json(rows[0], { status: 201 });
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Failed to submit score" }, { status: 500 });
  }
}
