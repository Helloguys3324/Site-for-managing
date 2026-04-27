import { AlertTriangle, Info } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

/**
 * AnomalyAlert — display IQR-detected abnormally low offers.
 * Per EU Directive 2014/24/EU Art. 69 — abnormally low tenders must be investigated.
 */
export default function AnomalyAlert({ anomalousOffers = [] }) {
  if (!anomalousOffers.length) return null;

  return (
    <div className="border border-orange-200 bg-orange-50 rounded-xl p-5 space-y-3">
      <div className="flex items-start gap-3">
        <AlertTriangle size={18} className="text-orange-500 mt-0.5 shrink-0" />
        <div>
          <div className="font-semibold text-orange-800 text-sm">
            Abnormally Low Offer{anomalousOffers.length > 1 ? "s" : ""} Detected
          </div>
          <div className="text-xs text-orange-700 mt-0.5">
            Per EU Directive 2014/24/EU Art. 69 — these offers must be reviewed
            and the bidder must provide justification before rejection.
          </div>
        </div>
      </div>
      <div className="space-y-2">
        {anomalousOffers.map((offer) => (
          <div
            key={offer.id}
            className="flex items-center justify-between gap-4 bg-white border border-orange-100 rounded-lg px-4 py-3"
          >
            <div>
              <div className="text-sm font-semibold text-slate-800">
                {offer.bidder_org_name}
              </div>
              <div className="text-xs text-slate-500 font-mono">
                {offer.reference_number}
              </div>
            </div>
            <div className="text-right">
              <div className="font-bold text-orange-700">
                {formatCurrency(offer.total_price)}
              </div>
              <div className="text-xs text-slate-400">IQR outlier</div>
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-start gap-2 text-xs text-orange-600 bg-orange-100 rounded-lg px-3 py-2">
        <Info size={13} className="shrink-0 mt-0.5" />
        Algorithm: Modified IQR method (Q1 − 1.5×IQR lower bound). Requires ≥4
        offers for meaningful detection.
      </div>
    </div>
  );
}
