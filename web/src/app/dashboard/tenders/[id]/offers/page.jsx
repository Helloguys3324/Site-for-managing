"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import useUser from "@/utils/useUser";
import {
  ArrowLeft,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
} from "lucide-react";

const STATUS_STYLES = {
  draft: "bg-slate-100 text-slate-600",
  submitted: "bg-blue-100 text-blue-700",
  under_review: "bg-yellow-100 text-yellow-700",
  qualified: "bg-emerald-100 text-emerald-700",
  awarded: "bg-teal-100 text-teal-700",
  withdrawn: "bg-slate-200 text-slate-500",
  disqualified: "bg-red-100 text-red-600",
  rejected: "bg-red-100 text-red-600",
};

const formatCurrency = (v) =>
  new Intl.NumberFormat("en-EU", { style: "currency", currency: "EUR" }).format(
    v || 0,
  );
const formatDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

export default function TenderOffersPage({ params }) {
  const { data: user } = useUser();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["tender-offers", params.id],
    queryFn: async () => {
      const res = await fetch(`/api/offers?tender_id=${params.id}`);
      if (!res.ok) throw new Error("Failed to fetch offers");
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

  const updateOfferStatus = useMutation({
    mutationFn: async ({ offerId, action }) => {
      const res = await fetch(`/api/offers/${offerId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["tender-offers", params.id] }),
  });

  const canManage = ["admin", "procurement_officer"].includes(user?.role);
  const offers = data?.items || [];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <a
          href={`/dashboard/tenders/${params.id}`}
          className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
        >
          <ArrowLeft size={20} className="text-slate-600" />
        </a>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Received Offers</h1>
          <p className="text-sm text-slate-500">
            {tender?.reference_number} · {tender?.title}
          </p>
        </div>
      </div>

      <div className="flex gap-4 flex-wrap">
        {[
          {
            label: "Total Offers",
            value: offers.length,
            color: "text-slate-900",
          },
          {
            label: "Submitted",
            value: offers.filter((o) =>
              ["submitted", "under_review", "qualified", "awarded"].includes(
                o.status,
              ),
            ).length,
            color: "text-blue-600",
          },
          {
            label: "Qualified",
            value: offers.filter((o) => o.status === "qualified").length,
            color: "text-emerald-600",
          },
          {
            label: "Withdrawn",
            value: offers.filter((o) => o.status === "withdrawn").length,
            color: "text-slate-400",
          },
        ].map((s) => (
          <div
            key={s.label}
            className="bg-white border border-slate-200 rounded-xl px-5 py-4 shadow-sm flex-1 min-w-[120px]"
          >
            <div className="text-2xl font-bold {s.color}">{s.value}</div>
            <div className="text-xs text-slate-500 mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      {isLoading && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 bg-slate-100 rounded-xl" />
          ))}
        </div>
      )}

      {!isLoading && offers.length === 0 && (
        <div className="flex flex-col items-center py-16 text-center">
          <Clock size={40} className="text-slate-300 mb-4" />
          <h3 className="text-lg font-semibold text-slate-700">
            No offers received yet
          </h3>
          <p className="text-slate-500 text-sm">
            Offers will appear here once bidders submit them.
          </p>
        </div>
      )}

      <div className="space-y-3">
        {offers.map((offer) => (
          <div
            key={offer.id}
            className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm"
          >
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="flex-1">
                <div className="flex items-center gap-3 flex-wrap mb-2">
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_STYLES[offer.status] || ""}`}
                  >
                    {offer.status.replace(/_/g, " ")}
                  </span>
                  <span className="text-xs font-mono text-slate-400">
                    {offer.reference_number}
                  </span>
                </div>
                <div className="font-semibold text-slate-900">
                  {offer.bidder_org_name}
                </div>
                <div className="text-sm text-slate-500 mt-1">
                  Submitted: {formatDate(offer.submitted_at)}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xl font-bold text-slate-900">
                  {formatCurrency(offer.total_price)}
                </div>
                {canManage && offer.status === "submitted" && (
                  <div className="flex gap-2 mt-3 justify-end">
                    <button
                      onClick={() =>
                        updateOfferStatus.mutate({
                          offerId: offer.id,
                          action: "qualify",
                        })
                      }
                      className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-medium hover:bg-emerald-500 flex items-center gap-1"
                    >
                      <CheckCircle2 size={14} /> Qualify
                    </button>
                    <button
                      onClick={() =>
                        updateOfferStatus.mutate({
                          offerId: offer.id,
                          action: "disqualify",
                        })
                      }
                      className="px-3 py-1.5 bg-red-50 text-red-600 border border-red-200 rounded-lg text-xs font-medium hover:bg-red-100 flex items-center gap-1"
                    >
                      <XCircle size={14} /> Disqualify
                    </button>
                  </div>
                )}
                {canManage && offer.status === "qualified" && (
                  <div className="flex gap-2 mt-3 justify-end">
                    <button
                      onClick={() =>
                        updateOfferStatus.mutate({
                          offerId: offer.id,
                          action: "award",
                        })
                      }
                      className="px-3 py-1.5 bg-teal-600 text-white rounded-lg text-xs font-medium hover:bg-teal-500 flex items-center gap-1"
                    >
                      <CheckCircle2 size={14} /> Award Contract
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
