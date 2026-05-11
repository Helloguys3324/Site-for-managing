"use client";
import { useState, useMemo } from "react";
import { Star, CheckCircle2, AlertCircle } from "lucide-react";
import Button from "@/components/shared/Button";
import { cn } from "@/lib/utils";

/**
 * ScoringForm — evaluator scores one offer against all criteria.
 * @param {{ offers: any[], criteria: any[], onSubmit: (data) => Promise<void>, currentUserId: string }} props
 */
export default function ScoringForm({
  offers = [],
  criteria = [],
  onSubmit,
  currentUserId,
}) {
  const [selectedOfferId, setSelectedOfferId] = useState("");
  const [scores, setScores] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const eligibleOffers = offers.filter(
    (o) => !["draft", "withdrawn"].includes(o.status),
  );
  const selectedOffer = eligibleOffers.find((o) => o.id === selectedOfferId);

  // ⚡ Bolt: Performance Optimization
  // Pre-computing a Map avoids O(N^2) array.find() lookups within the criteria mapping loop.
  // Impact: Improves rendering performance when evaluating an offer against many criteria.
  const existingScoresMap = useMemo(() => {
    const map = new Map();
    if (selectedOffer?.scores) {
      selectedOffer.scores.forEach((s) => {
        if (s.evaluator_id === currentUserId) {
          map.set(s.criteria_id, s);
        }
      });
    }
    return map;
  }, [selectedOffer, currentUserId]);

  const handleSubmit = async () => {
    if (!selectedOfferId) {
      setError("Select an offer first");
      return;
    }
    const missing = criteria.filter((c) => !scores[c.id] && scores[c.id] !== 0);
    if (missing.length > 0) {
      setError(`Score all ${criteria.length} criteria`);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({ offer_id: selectedOfferId, scores });
      setSuccess(true);
      setScores({});
      setSelectedOfferId("");
      setTimeout(() => setSuccess(false), 4000);
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 space-y-5">
      <div className="flex items-center gap-2">
        <Star size={18} className="text-blue-500" />
        <h2 className="font-semibold text-slate-900">Score an Offer</h2>
        <span className="ml-auto text-xs text-slate-400 bg-blue-50 px-2 py-0.5 rounded-full text-blue-600">
          Blind evaluation — you cannot see other evaluators' scores
        </span>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Select Offer *
        </label>
        <select
          className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={selectedOfferId}
          onChange={(e) => {
            setSelectedOfferId(e.target.value);
            setScores({});
          }}
        >
          <option value="">Choose an offer to score…</option>
          {eligibleOffers.map((o) => (
            <option key={o.id} value={o.id}>
              {o.bidder_org_name} — {o.reference_number}
            </option>
          ))}
        </select>
      </div>

      {selectedOfferId && criteria.length > 0 && (
        <div className="space-y-4">
          {criteria.map((c) => {
            const existing = existingScoresMap.get(c.id);
            const val = scores[c.id] ?? existing?.score ?? "";
            const pct =
              val !== ""
                ? Math.min((parseFloat(val) / c.max_score) * 100, 100)
                : 0;

            return (
              <div
                key={c.id}
                className="border border-slate-100 rounded-xl p-4"
              >
                <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-slate-800">
                      {c.title}
                    </span>
                    <span
                      className={cn(
                        "text-xs px-2 py-0.5 rounded-full font-semibold",
                        c.type === "price"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-blue-100 text-blue-700",
                      )}
                    >
                      {c.type}
                    </span>
                  </div>
                  <span className="text-xs text-slate-500">
                    Weight: <strong>{c.weight}%</strong> · Max: {c.max_score}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <input
                    type="number"
                    min="0"
                    max={c.max_score}
                    step="0.1"
                    className="w-28 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder={`0–${c.max_score}`}
                    value={val}
                    onChange={(e) =>
                      setScores((prev) => ({ ...prev, [c.id]: e.target.value }))
                    }
                  />
                  <div className="flex-1 bg-slate-100 rounded-full h-2.5">
                    <div
                      className="bg-blue-500 h-2.5 rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-sm font-semibold text-slate-700 w-12 text-right">
                    {pct.toFixed(0)}%
                  </span>
                </div>
                {existing && (
                  <p className="text-xs text-emerald-600 mt-2 flex items-center gap-1">
                    <CheckCircle2 size={12} /> Previously scored:{" "}
                    {existing.score}
                  </p>
                )}
              </div>
            );
          })}

          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
              <AlertCircle size={15} /> {error}
            </div>
          )}
          {success && (
            <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-700">
              <CheckCircle2 size={15} /> Scores submitted successfully!
            </div>
          )}

          <Button
            onClick={handleSubmit}
            loading={submitting}
            disabled={Object.keys(scores).length === 0}
          >
            Submit Scores for this Offer
          </Button>
        </div>
      )}
    </div>
  );
}
