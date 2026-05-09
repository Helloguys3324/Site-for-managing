import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";
import { calculateWsmScoresBatchWasm, detectAbnormallyLowWasm, rankOffersWasm } from "@/lib/wasm/evaluation_engine.js";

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

    // 1. O(N) grouping of scores by offer_id instead of filter inside map
    const scoresByOfferId = {};
    for (let i = 0; i < scores.length; i++) {
        const s = scores[i];
        if (!scoresByOfferId[s.offer_id]) scoresByOfferId[s.offer_id] = [];
        scoresByOfferId[s.offer_id].push(s);
    }

    // 2. Optimization for anomaly detection: Extract only >0 prices to array instead of map & filter
    const validPricesOffers = [];
    const validPrices = [];
    for (let i = 0; i < offers.length; i++) {
        const p = parseFloat(offers[i].total_price);
        if (p > 0) {
            validPricesOffers.push(offers[i]);
            validPrices.push(p);
        }
    }

    const anomalyIndices = await detectAbnormallyLowWasm(validPrices);
    const anomalousOfferIds = new Set(
      anomalyIndices.map((i) => validPricesOffers[i]?.id).filter(Boolean),
    );

    // 3. Batch compute WSM scores instead of making multiple JS-WASM transitions
    const offersScoresData = offers.map(offer => scoresByOfferId[offer.id] || []);
    const calculatedTotalScores = await calculateWsmScoresBatchWasm(offersScoresData);

    const evaluated = [];
    for (let i = 0; i < offers.length; i++) {
        const offer = offers[i];
        const offerScores = scoresByOfferId[offer.id] || [];
        evaluated.push({
            ...offer,
            scores: offerScores,
            total_score: calculatedTotalScores[i],
            is_abnormally_low: anomalousOfferIds.has(offer.id),
        });
    }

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
      await sql`SELECT role FROM auth_users WHERE id = ${session.user.id}`;
    const user = userRows[0];
    if (!["admin", "evaluator", "procurement_officer"].includes(user.role)) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { offer_id, criteria_id, score } = body;
    if (!offer_id || !criteria_id || score === undefined) {
      return Response.json(
        { error: "offer_id, criteria_id, score required" },
        { status: 400 },
      );
    }

    // Upsert score
    const rows = await sql`
      INSERT INTO evaluation_scores (offer_id, criteria_id, evaluator_id, score)
      VALUES (${offer_id}, ${criteria_id}, ${session.user.id}, ${score})
      ON CONFLICT (offer_id, criteria_id, evaluator_id)
      DO UPDATE SET score = EXCLUDED.score
      RETURNING *
    `;

    // Replace < with \u003c to prevent XSS in audit logs serialized data
    const auditData = JSON.stringify({ offer_id, criteria_id, score }).replace(/</g, '\\u003c');
    await sql`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, new_values)
      VALUES (${session.user.id}, 'EVALUATION_SCORE', 'evaluation_score', ${rows[0].id},
        ${auditData})
    `;

    return Response.json(rows[0], { status: 201 });
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Failed to submit score" }, { status: 500 });
  }
}
