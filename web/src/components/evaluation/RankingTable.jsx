import { Trophy } from "lucide-react";
import StatusBadge from "@/components/shared/StatusBadge";
import { formatCurrency } from "@/lib/utils";
import { useMemo } from "react";

const RANK_STYLES = [
  "bg-amber-400 text-white",
  "bg-slate-300 text-white",
  "bg-orange-300 text-white",
];

/**
 * RankingTable — WSM-ranked offer table with medal badges.
 * @param {{ offers: any[], criteria: any[] }} props
 */
export default function RankingTable({ offers = [], criteria = [] }) {
  if (!offers.length) return null;

  // Pre-compute score lookups to avoid O(N^2) searches inside render loop
  const offerScoresLookup = useMemo(() => {
    const lookup = new Map();
    for (let i = 0; i < offers.length; i++) {
        const offer = offers[i];
        const scoresMap = new Map();
        if (offer.scores) {
            for (let j = 0; j < offer.scores.length; j++) {
                const s = offer.scores[j];
                scoresMap.set(s.criteria_id, s);
            }
        }
        lookup.set(offer.id, scoresMap);
    }
    return lookup;
  }, [offers]);

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
      <div className="p-5 border-b border-slate-100 flex items-center gap-2">
        <Trophy size={18} className="text-amber-500" />
        <h2 className="font-semibold text-slate-900">
          Final Ranking — WSM Algorithm
        </h2>
        <span className="ml-auto text-xs text-slate-400 font-mono">
          Tie-breaking: Score → Price → Submission Time → Ref#
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              <th className="px-5 py-3 text-left font-medium text-slate-600 w-16">
                Rank
              </th>
              <th className="px-5 py-3 text-left font-medium text-slate-600">
                Supplier
              </th>
              <th className="px-5 py-3 text-right font-medium text-slate-600">
                WSM Score
              </th>
              <th className="px-5 py-3 text-right font-medium text-slate-600">
                Price
              </th>
              <th className="px-5 py-3 text-left font-medium text-slate-600">
                Status
              </th>
              {criteria.map((c) => (
                <th
                  key={c.id}
                  className="px-4 py-3 text-right font-medium text-slate-600 text-xs whitespace-nowrap"
                >
                  {c.title} ({c.weight}%)
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {offers.map((offer) => {
              const scoreMap = offerScoresLookup.get(offer.id);
              return (
                <tr
                  key={offer.id}
                  className={
                    offer.rank === 1 ? "bg-amber-50" : "hover:bg-slate-50"
                  }
                >
                  <td className="px-5 py-4">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${RANK_STYLES[offer.rank - 1] || "bg-slate-100 text-slate-600"}`}
                    >
                      {offer.rank}
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <div className="font-semibold text-slate-800">
                      {offer.bidder_org_name}
                    </div>
                    <div className="text-xs text-slate-400 font-mono">
                      {offer.reference_number}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <span className="font-bold text-slate-900">
                      {offer.total_score !== null &&
                      offer.total_score !== undefined
                        ? Number(offer.total_score).toFixed(2)
                        : "—"}
                    </span>
                    <span className="text-slate-400 text-xs"> /100</span>
                  </td>
                  <td className="px-5 py-4 text-right font-semibold text-slate-800">
                    {formatCurrency(offer.total_price)}
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge status={offer.status} />
                  </td>
                  {criteria.map((c) => {
                    const score = scoreMap?.get(c.id);
                    return (
                      <td
                        key={c.id}
                        className="px-4 py-4 text-right text-slate-600"
                      >
                        {score ? Number(score.score).toFixed(1) : "—"}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 text-xs text-slate-500">
        WSM: TotalScore = Σ (weight_i × score_i / max_score_i). Scores are
        averaged across all evaluators before weighting.
      </div>
    </div>
  );
}
