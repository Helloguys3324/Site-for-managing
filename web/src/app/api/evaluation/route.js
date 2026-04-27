import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";

// WSM scoring algorithm (engine/scoring from master plan)
function calculateWsmScore(scores) {
  let total = 0;
  for (const s of scores) {
    const normalized =
      (parseFloat(s.score) / parseFloat(s.max_score)) * parseFloat(s.weight);
    total += normalized;
  }
  return Math.round(total * 100) / 100;
}

// Abnormally low tender detection — IQR method (engine/anomaly from master plan)
function detectAbnormallyLow(prices, thresholdFactor = 1.5) {
  if (prices.length < 4) return [];
  const sorted = [...prices].sort((a, b) => a - b);
  const n = sorted.length;
  const q1 = sorted[Math.floor(n / 4)];
  const q3 = sorted[Math.floor((3 * n) / 4)];
  const iqr = q3 - q1;
  const lowerBound = q1 - thresholdFactor * iqr;
  return prices
    .map((p, i) => (p < lowerBound ? i : -1))
    .filter((i) => i !== -1);
}

// Rank offers — multi-key sort (engine/ranking from master plan §8.4)
function rankOffers(evaluatedOffers) {
  return [...evaluatedOffers].sort((a, b) => {
    if (b.total_score !== a.total_score) return b.total_score - a.total_score;
    if (parseFloat(a.total_price || 0) !== parseFloat(b.total_price || 0))
      return parseFloat(a.total_price || 0) - parseFloat(b.total_price || 0);
    if (a.submitted_at && b.submitted_at)
      return new Date(a.submitted_at) - new Date(b.submitted_at);
    return (a.reference_number || "").localeCompare(b.reference_number || "");
  });
}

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

    // Anomaly detection on prices (before shuffling)
    const prices = offers.map((o) => parseFloat(o.total_price)).filter(Boolean);
    const anomalyIndices = detectAbnormallyLow(prices);
    const anomalousOfferIds = new Set(
      anomalyIndices
        .map((i) => offers.filter((o) => parseFloat(o.total_price) > 0)[i]?.id)
        .filter(Boolean),
    );

    // Compute WSM per offer
    const evaluated = offers.map((offer) => {
      const offerScores = scores.filter((s) => s.offer_id === offer.id);
      const total_score = offerScores.length
        ? calculateWsmScore(offerScores)
        : null;
      return {
        ...offer,
        scores: offerScores,
        total_score,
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
    const ranked = rankOffers(fullyScored);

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
