"use client";
import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import useUser from "@/utils/useUser";
import {
  ArrowLeft,
  AlertTriangle,
  Star,
  Trophy,
  TrendingDown,
  Printer,
} from "lucide-react";

const formatCurrency = (v) =>
  new Intl.NumberFormat("en-EU", { style: "currency", currency: "EUR" }).format(
    v || 0,
  );

export default function EvaluatePage({ params }) {
  const { data: user } = useUser();
  const qc = useQueryClient();
  const [scores, setScores] = useState({});
  const [selectedOffer, setSelectedOffer] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["evaluation", params.id],
    queryFn: async () => {
      const res = await fetch(`/api/evaluation?tender_id=${params.id}`);
      if (!res.ok) throw new Error("Failed to fetch evaluation data");
      return res.json();
    },
  });

  const { data: tender } = useQuery({
    queryKey: ["tender", params.id],
    queryFn: async () => {
      const res = await fetch(`/api/tenders/${params.id}`);
      if (!res.ok) throw new Error();
      return res.json();
    },
  });

  const submitScore = useMutation({
    mutationFn: async ({ offer_id, criteria_id, score }) => {
      const res = await fetch("/api/evaluation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offer_id, criteria_id, score }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["evaluation", params.id] });
      setSubmitSuccess(true);
      setSubmitError(null);
      setTimeout(() => setSubmitSuccess(false), 3000);
    },
    onError: (e) => setSubmitError(e.message),
  });

  const handleScoreSubmit = async () => {
    if (!selectedOffer) return;
    for (const [criteriaId, score] of Object.entries(scores)) {
      if (score === "" || score === null) continue;
      await submitScore.mutateAsync({
        offer_id: selectedOffer,
        criteria_id: criteriaId,
        score: parseFloat(score),
      });
    }
  };

  const canEvaluate = ["admin", "evaluator", "procurement_officer"].includes(
    user?.role,
  );
  const offers = data?.offers || [];
  const ranking = data?.ranking || [];
  const criteria = data?.criteria || [];
  const anomalyCount = data?.anomaly_count || 0;

  // O(1) lookup map to avoid O(N^2) lookups inside the criteria mapping loop
  const selectedOfferObj = useMemo(() => {
    if (!selectedOffer || !offers) return null;
    return offers.find((o) => o.id === selectedOffer);
  }, [offers, selectedOffer]);

  const existingScoreMap = useMemo(() => {
    const map = new Map();
    if (selectedOfferObj?.scores) {
      for (const s of selectedOfferObj.scores) {
        if (s.evaluator_id === user?.id) map.set(s.criteria_id, s);
      }
    }
    return map;
  }, [selectedOfferObj?.scores, user?.id]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-32 bg-slate-100 rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <a
          href={`/dashboard/tenders/${params.id}`}
          className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
        >
          <ArrowLeft size={20} className="text-slate-600" />
        </a>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-slate-900">
            Evaluation & Ranking
          </h1>
          <p className="text-sm text-slate-500">
            {tender?.reference_number} · {tender?.title}
          </p>
        </div>
        <button
          onClick={() => window.print()}
          className="print:hidden btn-secondary bg-white hover:bg-slate-50 text-slate-700 shadow-sm border border-slate-200"
        >
          <Printer size={18} /> Print Protocol
        </button>
      </div>

      {anomalyCount > 0 && (
        <div className="p-4 bg-orange-50 border border-orange-200 rounded-xl flex items-start gap-3">
          <TrendingDown size={18} className="text-orange-600 shrink-0 mt-0.5" />
          <div className="text-sm text-orange-800">
            <strong>Anomaly Alert:</strong> {anomalyCount} offer
            {anomalyCount > 1 ? "s" : ""} flagged as abnormally low using the
            IQR method. These may require additional justification per EU
            Directive 2014/24/EU Art. 69.
          </div>
        </div>
      )}

      {/* Ranking Table */}
      {ranking.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center gap-2">
            <Trophy size={18} className="text-amber-500" />
            <h2 className="font-semibold text-slate-900">
              Final Ranking (WSM Algorithm)
            </h2>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-5 py-3 text-left font-medium text-slate-600">
                  Rank
                </th>
                <th className="px-5 py-3 text-left font-medium text-slate-600">
                  Supplier
                </th>
                <th className="px-5 py-3 text-right font-medium text-slate-600">
                  Total Score
                </th>
                <th className="px-5 py-3 text-right font-medium text-slate-600">
                  Price
                </th>
                <th className="px-5 py-3 text-left font-medium text-slate-600">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ranking.map((offer) => (
                <tr
                  key={offer.id}
                  className={offer.rank === 1 ? "bg-amber-50" : ""}
                >
                  <td className="px-5 py-4">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${offer.rank === 1 ? "bg-amber-400 text-white" : offer.rank === 2 ? "bg-slate-300 text-white" : offer.rank === 3 ? "bg-orange-300 text-white" : "bg-slate-100 text-slate-600"}`}
                    >
                      {offer.rank}
                    </div>
                  </td>
                  <td className="px-5 py-4 font-medium text-slate-800">
                    {offer.bidder_org_name}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <span className="font-bold text-slate-900">
                      {offer.total_score?.toFixed(2)}
                    </span>
                    <span className="text-slate-400 text-xs"> /100</span>
                  </td>
                  <td className="px-5 py-4 text-right font-semibold text-slate-800">
                    {formatCurrency(offer.total_price)}
                  </td>
                  <td className="px-5 py-4">
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                      {offer.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="p-4 bg-slate-50 border-t border-slate-100 text-xs text-slate-500">
            Ranking algorithm: Weighted Sum Model (WSM). Tie-breaking: lower
            price → earlier submission → reference number.
          </div>
        </div>
      )}

      {/* Scoring Interface */}
      {canEvaluate && offers.length > 0 && (
        <div className="print:hidden bg-white border border-slate-200 rounded-xl shadow-sm p-5 space-y-5">
          <div className="flex items-center gap-2">
            <Star size={18} className="text-blue-500" />
            <h2 className="font-semibold text-slate-900">Score an Offer</h2>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Select Offer
            </label>
            <select
              className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={selectedOffer || ""}
              onChange={(e) => {
                setSelectedOffer(e.target.value);
                setScores({});
              }}
            >
              <option value="">Choose an offer to score...</option>
              {offers
                .filter((o) => !["draft", "withdrawn"].includes(o.status))
                .map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.bidder_org_name} — {formatCurrency(o.total_price)} (
                    {o.reference_number})
                  </option>
                ))}
            </select>
          </div>

          {selectedOffer && criteria.length > 0 && (
            <div className="space-y-4">
              {criteria.map((c) => {
                const existingScore = existingScoreMap.get(c.id);
                return (
                  <div
                    key={c.id}
                    className="border border-slate-100 rounded-lg p-4"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <span className="font-medium text-slate-800">
                          {c.title}
                        </span>
                        <span
                          className={`ml-2 px-2 py-0.5 rounded-full text-xs ${c.type === "price" ? "bg-emerald-100 text-emerald-700" : "bg-blue-100 text-blue-700"}`}
                        >
                          {c.type}
                        </span>
                      </div>
                      <span className="text-sm text-slate-500">
                        Weight: {c.weight}%
                      </span>
                    </div>
                    <div className="flex items-center gap-4">
                      <input
                        type="number"
                        min="0"
                        max={c.max_score}
                        className="w-28 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder={`0-${c.max_score}`}
                        value={scores[c.id] ?? existingScore?.score ?? ""}
                        onChange={(e) =>
                          setScores((prev) => ({
                            ...prev,
                            [c.id]: e.target.value,
                          }))
                        }
                      />
                      <div className="flex-1 bg-slate-100 rounded-full h-2">
                        <div
                          className="bg-blue-500 h-2 rounded-full transition-all"
                          style={{
                            width: `${(parseFloat(scores[c.id] || existingScore?.score || 0) / c.max_score) * 100}%`,
                          }}
                        />
                      </div>
                      <span className="text-sm text-slate-500">
                        Max: {c.max_score}
                      </span>
                    </div>
                    {existingScore && (
                      <p className="text-xs text-emerald-600 mt-2">
                        Previously scored: {existingScore.score}
                      </p>
                    )}
                  </div>
                );
              })}

              {submitError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                  {submitError}
                </div>
              )}
              {submitSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-600 text-sm">
                  Scores submitted successfully!
                </div>
              )}

              <button
                onClick={handleScoreSubmit}
                disabled={
                  submitScore.isPending || Object.keys(scores).length === 0
                }
                className="px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-500 disabled:opacity-50 transition-colors"
              >
                {submitScore.isPending ? "Submitting..." : "Submit Scores"}
              </button>
            </div>
          )}
        </div>
      )}

      {/* All Offers Overview */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h2 className="font-semibold text-slate-900">All Offers</h2>
        </div>
        {offers.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-sm">
            No offers to evaluate yet
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-5 py-3 text-left font-medium text-slate-600">
                  Supplier
                </th>
                <th className="px-5 py-3 text-right font-medium text-slate-600">
                  Price
                </th>
                <th className="px-5 py-3 text-right font-medium text-slate-600">
                  Score
                </th>
                <th className="px-5 py-3 text-right font-medium text-slate-600">
                  Criteria Scored
                </th>
                <th className="px-5 py-3 text-center font-medium text-slate-600">
                  Flag
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {offers.map((offer) => (
                <tr
                  key={offer.id}
                  className={offer.is_abnormally_low ? "bg-orange-50" : ""}
                >
                  <td className="px-5 py-4 font-medium text-slate-800">
                    {offer.bidder_org_name}
                  </td>
                  <td className="px-5 py-4 text-right text-slate-700">
                    {formatCurrency(offer.total_price)}
                  </td>
                  <td className="px-5 py-4 text-right font-bold text-slate-900">
                    {offer.total_score !== null ? (
                      offer.total_score?.toFixed(2)
                    ) : (
                      <span className="text-slate-400 font-normal">—</span>
                    )}
                  </td>
                  <td className="px-5 py-4 text-right text-slate-500">
                    {offer.scores?.length || 0} / {criteria.length}
                  </td>
                  <td className="px-5 py-4 text-center">
                    {offer.is_abnormally_low && (
                      <span
                        title="Abnormally low price detected (IQR method)"
                        className="px-1.5 py-0.5 bg-orange-100 text-orange-700 rounded text-xs font-bold"
                      >
                        ⚠ LOW
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Print-only Signature Block */}
      <div className="hidden print:block mt-16 space-y-12">
        <div className="text-center mb-12">
          <h3 className="text-lg font-bold text-slate-900 uppercase">Evaluation Committee Protocol</h3>
          <p className="text-sm text-slate-600 mt-2">
            This document confirms the final ranking and evaluation scores for the tender 
            <strong className="text-slate-900"> {tender?.reference_number}</strong>.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-16 mt-20">
          <div className="border-t border-slate-800 pt-2 text-center">
            <div className="font-bold text-slate-900">Procurement Officer</div>
            <div className="text-xs text-slate-500 mt-1">Signature & Date</div>
          </div>
          <div className="border-t border-slate-800 pt-2 text-center">
            <div className="font-bold text-slate-900">Committee Chair</div>
            <div className="text-xs text-slate-500 mt-1">Signature & Date</div>
          </div>
        </div>
        <div className="text-center text-[10px] text-slate-400 mt-12">
          Generated automatically by SafeTender System on {new Date().toLocaleDateString('en-GB')}
        </div>
      </div>
    </div>
  );
}
