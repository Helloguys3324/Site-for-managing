"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import useUser from "@/utils/useUser";
import { formatCurrency, formatDate, humanize } from "@/lib/utils";
import { Plus, Clock, Search, ChevronRight, AlertTriangle } from "lucide-react";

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

export default function OffersPage() {
  const { data: user } = useUser();
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("all");

  const { data, isLoading, error } = useQuery({
    queryKey: ["offers", statusFilter],
    queryFn: async () => {
      const p = new URLSearchParams();
      if (statusFilter !== "all") p.set("status", statusFilter);
      const res = await fetch(`/api/offers?${p}`);
      if (!res.ok) throw new Error("Failed to fetch offers");
      return res.json();
    },
  });

  const submitOffer = useMutation({
    mutationFn: async (offerId) => {
      const res = await fetch(`/api/offers/${offerId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "submit" }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["offers"] }),
  });

  const withdrawOffer = useMutation({
    mutationFn: async (offerId) => {
      const res = await fetch(`/api/offers/${offerId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "withdraw" }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["offers"] }),
  });

  const isBidder = user?.role === "bidder";
  const offers = data?.items || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-heading">
            {isBidder ? "My Offers" : "All Offers"}
          </h1>
          <p className="page-subheading">
            {isBidder
              ? "Track and manage your submitted bids"
              : "Overview of all offers in the system"}
          </p>
        </div>
        {isBidder && (
          <a href="/dashboard/search" className="btn-primary">
            <Search size={16} /> Browse Tenders
          </a>
        )}
      </div>

      <div className="section-card p-4">
        <select
          className="input-field w-full sm:w-auto min-w-[200px]"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Statuses</option>
          {[
            "draft",
            "submitted",
            "under_review",
            "qualified",
            "awarded",
            "withdrawn",
            "disqualified",
            "rejected",
          ].map((s) => (
            <option key={s} value={s}>
              {humanize(s)}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
          <AlertTriangle size={18} />
          <span>Failed to load offers. Please try again.</span>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3 stagger">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-28 animate-slide-up" />
          ))}
        </div>
      ) : offers.length === 0 ? (
        <div className="empty-state animate-scale-in">
          <Clock className="empty-state-icon" size={48} />
          <h3 className="empty-state-title">No offers found</h3>
          <p className="empty-state-desc">
            {statusFilter !== "all"
              ? "No offers match your filter."
              : isBidder
              ? "You haven't submitted any offers yet. Browse open tenders to participate."
              : "No offers in the system."}
          </p>
          {isBidder && statusFilter === "all" && (
            <a href="/dashboard/search" className="btn-primary mt-4">
              Browse Tenders
            </a>
          )}
        </div>
      ) : (
        <div className="space-y-3 stagger">
          {offers.map((offer) => (
            <a
              key={offer.id}
              href={`/dashboard/offers/${offer.id}`}
              className="card-interactive block animate-slide-up"
            >
              <div className="p-5">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 flex-wrap mb-2">
                      <span className={`badge ${STATUS_STYLES[offer.status] || "bg-slate-100 text-slate-600"}`}>
                        {humanize(offer.status)}
                      </span>
                      <span className="text-xs font-mono text-slate-400">
                        {offer.reference_number}
                      </span>
                    </div>
                    <div className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors truncate">
                      {offer.tender_title}
                    </div>
                    <div className="text-sm text-slate-500 mt-0.5">
                      Tender ref: <span className="font-mono">{offer.tender_ref}</span>
                    </div>
                    {!isBidder && (
                      <div className="text-sm text-slate-500 mt-0.5 truncate">
                        Bidder: <span className="font-medium text-slate-700">{offer.bidder_org_name}</span>
                      </div>
                    )}
                    <div className="text-xs text-slate-400 mt-1.5 flex items-center gap-1">
                      <Clock size={12} />
                      Submitted: {formatDate(offer.submitted_at)}
                    </div>
                  </div>
                  
                  <div className="text-right flex flex-col items-end gap-3 shrink-0">
                    <div className="text-lg font-bold text-slate-900 tabular-nums">
                      {formatCurrency(offer.total_price)}
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {isBidder && offer.status === "draft" && (
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            submitOffer.mutate(offer.id);
                          }}
                          disabled={submitOffer.isPending}
                          className="btn-primary py-1.5 px-3 text-xs"
                        >
                          Submit Offer
                        </button>
                      )}
                      {isBidder && offer.status === "submitted" && (
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            withdrawOffer.mutate(offer.id);
                          }}
                          disabled={withdrawOffer.isPending}
                          className="btn-danger py-1.5 px-3 text-xs"
                        >
                          Withdraw
                        </button>
                      )}
                      <div className="p-1.5 rounded-lg bg-slate-50 text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition-all ml-1">
                        <ChevronRight size={18} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
