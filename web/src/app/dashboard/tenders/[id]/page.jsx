"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import useUser from "@/utils/useUser";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  ArrowLeft,
  Plus,
  Trash2,
  FileText,
  Calendar,
  Euro,
  Gavel,
  ChevronRight,
  Send,
} from "lucide-react";

const STATUS_STYLES = {
  draft: "bg-slate-100 text-slate-600",
  published: "bg-blue-100 text-blue-700",
  submission_open: "bg-emerald-100 text-emerald-700",
  submission_closed: "bg-orange-100 text-orange-700",
  under_evaluation: "bg-purple-100 text-purple-700",
  awarded: "bg-teal-100 text-teal-700",
  completed: "bg-slate-200 text-slate-600",
  cancelled: "bg-red-100 text-red-600",
};

const ACTIONS = {
  draft: [
    {
      label: "Publish",
      action: "publish",
      color: "bg-blue-600 hover:bg-blue-500",
    },
  ],
  published: [
    {
      label: "Open for Submissions",
      action: "open_submissions",
      color: "bg-emerald-600 hover:bg-emerald-500",
    },
  ],
  submission_open: [
    {
      label: "Close Submissions",
      action: "close_submissions",
      color: "bg-orange-600 hover:bg-orange-500",
    },
  ],
  submission_closed: [
    {
      label: "Start Evaluation",
      action: "start_evaluation",
      color: "bg-purple-600 hover:bg-purple-500",
    },
  ],
  under_evaluation: [
    {
      label: "Award Tender",
      action: "award",
      color: "bg-teal-600 hover:bg-teal-500",
    },
  ],
  awarded: [
    {
      label: "Mark Complete",
      action: "complete",
      color: "bg-slate-600 hover:bg-slate-500",
    },
  ],
};

export default function TenderDetailPage({ params }) {
  const { data: user } = useUser();
  const qc = useQueryClient();
  const [newLot, setNewLot] = useState({
    title: "",
    description: "",
    value: "",
  });
  const [newCriteria, setNewCriteria] = useState({
    title: "",
    weight: "",
    type: "quality",
    max_score: "100",
  });
  const [actionError, setActionError] = useState(null);
  const [createOfferError, setCreateOfferError] = useState(null);

  const { data: tender, isLoading } = useQuery({
    queryKey: ["tender", params.id],
    queryFn: async () => {
      const res = await fetch(`/api/tenders/${params.id}`);
      if (!res.ok) throw new Error("Failed to fetch tender");
      return res.json();
    },
  });

  const transition = useMutation({
    mutationFn: async (action) => {
      const res = await fetch(`/api/tenders/${params.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tender", params.id] });
      setActionError(null);
    },
    onError: (e) => setActionError(e.message),
  });

  const addLot = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/tenders/${params.id}/lots`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newLot.title,
          description: newLot.description,
          value: newLot.value ? parseFloat(newLot.value) : null,
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tender", params.id] });
      setNewLot({ title: "", description: "", value: "" });
    },
  });

  const deleteLot = useMutation({
    mutationFn: async (lotId) => {
      await fetch(`/api/tenders/${params.id}/lots?lot_id=${lotId}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tender", params.id] }),
  });

  const addCriteria = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/tenders/${params.id}/criteria`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newCriteria.title,
          weight: parseFloat(newCriteria.weight),
          type: newCriteria.type,
          max_score: parseInt(newCriteria.max_score),
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tender", params.id] });
      setNewCriteria({
        title: "",
        weight: "",
        type: "quality",
        max_score: "100",
      });
    },
  });

  const deleteCriteria = useMutation({
    mutationFn: async (id) => {
      await fetch(`/api/tenders/${params.id}/criteria?criteria_id=${id}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tender", params.id] }),
  });

  const createOffer = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/offers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tender_id: params.id }),
      });
      if (!res.ok)
        throw new Error((await res.json()).error || "Failed to create offer");
      return res.json();
    },
    onSuccess: (offer) => {
      qc.invalidateQueries({ queryKey: ["offers"] });
      if (typeof window !== "undefined") {
        window.location.href = `/dashboard/offers/${offer.id}`;
      }
    },
    onError: (e) => setCreateOfferError(e.message),
  });

  const canManage = ["admin", "procurement_officer"].includes(user?.role);
  const isExternalTender = tender?._source === "mtender";
  const canManageMutableTender = canManage && !isExternalTender;
  const isDraft = tender?.status === "draft";
  const currentActions = (ACTIONS[tender?.status] || []).filter(
    () => canManageMutableTender,
  );
  const totalCriteriaWeight =
    tender?.criteria?.reduce((s, c) => s + parseFloat(c.weight), 0) || 0;

  const isBidder = user?.role === "bidder";
  const canBid =
    isBidder &&
    !isExternalTender &&
    ["published", "submission_open"].includes(tender?.status);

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
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-start gap-4">
        <a
          href="/dashboard/tenders"
          className="p-2 rounded-lg hover:bg-slate-100 transition-colors mt-1"
        >
          <ArrowLeft size={20} className="text-slate-600" />
        </a>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap mb-1">
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_STYLES[tender?.status] || ""}`}
            >
              {tender?.status?.replace(/_/g, " ")}
            </span>
            <span className="text-xs text-slate-400 font-mono">
              {tender?.reference_number}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">{tender?.title}</h1>
          <p className="text-sm text-slate-500 mt-1">{tender?.org_name}</p>
        </div>
      </div>

      {actionError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
          {actionError}
        </div>
      )}
      {createOfferError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
          {createOfferError}
        </div>
      )}
      {isExternalTender && (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-blue-700 text-sm">
          This is a live MTender record. Editing and offer submission are disabled in read-only mode.
        </div>
      )}
      {canBid && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 flex items-center justify-between gap-4">
          <div>
            <div className="font-semibold text-emerald-800">
              This tender is accepting offers
            </div>
            <div className="text-sm text-emerald-700 mt-0.5">
              Create a draft offer and submit it before the deadline.
            </div>
          </div>
          <button
            onClick={() => createOffer.mutate()}
            disabled={createOffer.isPending}
            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-500 disabled:opacity-50 shrink-0"
          >
            <Send size={16} />{" "}
            {createOffer.isPending ? "Creating…" : "Create Offer"}
          </button>
        </div>
      )}

      {/* Meta cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Estimated Value",
            value: formatCurrency(
              tender?.estimated_value,
              false,
              tender?.currency,
            ),
            icon: Euro,
          },
          {
            label: "Deadline",
            value: formatDate(tender?.submission_deadline),
            icon: Calendar,
          },
          {
            label: "Lots",
            value: `${tender?.lots?.length || 0} lots`,
            icon: Gavel,
          },
          {
            label: "Criteria",
            value: `${tender?.criteria?.length || 0} criteria`,
            icon: FileText,
          },
        ].map((m) => (
          <div
            key={m.label}
            className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm"
          >
            <div className="flex items-center gap-2 mb-1">
              <m.icon size={14} className="text-slate-400" />
              <span className="text-xs text-slate-500">{m.label}</span>
            </div>
            <div className="font-semibold text-slate-900 text-sm">
              {m.value}
            </div>
          </div>
        ))}
      </div>

      {/* Description */}
      {tender?.description && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <h2 className="font-semibold text-slate-900 mb-2">Description</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {tender.description}
          </p>
        </div>
      )}

      {/* Actions */}
      {currentActions.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <h2 className="font-semibold text-slate-900 mb-4">
            Workflow Actions
          </h2>
          {!isDraft && (
            <div className="mb-3 p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-700 text-xs">
              <strong>Guard checks:</strong> Publishing requires ≥1 lot, ≥1
              criterion, and weights summing to 100%.
            </div>
          )}
          <div className="flex gap-3 flex-wrap">
            {currentActions.map((a) => (
              <button
                key={a.action}
                onClick={() => transition.mutate(a.action)}
                disabled={transition.isPending}
                className={`px-4 py-2 ${a.color} text-white rounded-lg text-sm font-medium disabled:opacity-50 transition-colors`}
              >
                {transition.isPending ? "Processing..." : a.label}
              </button>
            ))}
            {canManageMutableTender &&
              !["completed", "cancelled"].includes(tender?.status) && (
                <button
                  onClick={() => transition.mutate("cancel")}
                  disabled={transition.isPending}
                  className="px-4 py-2 bg-red-50 text-red-600 border border-red-200 rounded-lg text-sm font-medium hover:bg-red-100 disabled:opacity-50"
                >
                  Cancel Tender
                </button>
              )}
          </div>
        </div>
      )}

      {/* Navigation to sub-pages */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <a
          href={`/dashboard/tenders/${params.id}/offers`}
          className="flex items-center justify-between bg-white border border-slate-200 rounded-xl p-5 hover:border-blue-300 hover:shadow-md transition-all group"
        >
          <div>
            <div className="font-semibold text-slate-900 group-hover:text-blue-600">
              Received Offers
            </div>
            <div className="text-sm text-slate-500">
              View and manage submitted bids
            </div>
          </div>
          <ChevronRight
            size={20}
            className="text-slate-300 group-hover:text-blue-400"
          />
        </a>
        <a
          href={`/dashboard/tenders/${params.id}/evaluate`}
          className="flex items-center justify-between bg-white border border-slate-200 rounded-xl p-5 hover:border-blue-300 hover:shadow-md transition-all group"
        >
          <div>
            <div className="font-semibold text-slate-900 group-hover:text-blue-600">
              Evaluation & Ranking
            </div>
            <div className="text-sm text-slate-500">
              Score offers and view rankings
            </div>
          </div>
          <ChevronRight
            size={20}
            className="text-slate-300 group-hover:text-blue-400"
          />
        </a>
      </div>

      {/* Lots */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Tender Lots</h2>
        </div>
        {isDraft && canManageMutableTender && (
          <div className="p-5 border-b border-slate-100 bg-slate-50">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                className="sm:col-span-2 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                placeholder="Lot title"
                value={newLot.title}
                onChange={(e) =>
                  setNewLot({ ...newLot, title: e.target.value })
                }
              />
              <input
                className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                placeholder="Description"
                value={newLot.description}
                onChange={(e) =>
                  setNewLot({ ...newLot, description: e.target.value })
                }
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  min="0"
                  className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  placeholder="Value"
                  value={newLot.value}
                  onChange={(e) =>
                    setNewLot({ ...newLot, value: e.target.value })
                  }
                />
                <button
                  onClick={() => addLot.mutate()}
                  disabled={!newLot.title}
                  className="px-3 bg-blue-600 text-white rounded-lg hover:bg-blue-500 disabled:opacity-50"
                >
                  <Plus size={18} />
                </button>
              </div>
            </div>
          </div>
        )}
        {!tender?.lots?.length ? (
          <div className="p-8 text-center text-slate-400 text-sm">
            No lots added yet
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-5 py-3 text-left font-medium text-slate-600">
                  Title
                </th>
                <th className="px-5 py-3 text-left font-medium text-slate-600">
                  Description
                </th>
                <th className="px-5 py-3 text-right font-medium text-slate-600">
                  Value
                </th>
                  {isDraft && canManageMutableTender && (
                    <th className="px-5 py-3"></th>
                  )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tender.lots.map((lot) => (
                <tr key={lot.id}>
                  <td className="px-5 py-4 font-medium text-slate-800">
                    {lot.title}
                  </td>
                  <td className="px-5 py-4 text-slate-500">
                    {lot.description || "—"}
                  </td>
                  <td className="px-5 py-4 text-right font-semibold text-slate-800">
                    {lot.value
                      ? formatCurrency(
                          lot.value,
                          false,
                          lot.currency || tender?.currency,
                        )
                      : "—"}
                  </td>
                  {isDraft && canManageMutableTender && (
                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => deleteLot.mutate(lot.id)}
                        className="text-red-400 hover:text-red-600"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Evaluation Criteria */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Evaluation Criteria</h2>
          <span
            className={`text-sm font-semibold ${Math.abs(totalCriteriaWeight - 100) < 0.01 ? "text-emerald-600" : "text-orange-600"}`}
          >
            Weight: {totalCriteriaWeight.toFixed(0)}% / 100%
          </span>
        </div>
        {isDraft && canManageMutableTender && (
          <div className="p-5 border-b border-slate-100 bg-slate-50">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <input
                className="sm:col-span-2 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                placeholder="Criterion name"
                value={newCriteria.title}
                onChange={(e) =>
                  setNewCriteria({ ...newCriteria, title: e.target.value })
                }
              />
              <select
                className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                value={newCriteria.type}
                onChange={(e) =>
                  setNewCriteria({ ...newCriteria, type: e.target.value })
                }
              >
                <option value="quality">Quality</option>
                <option value="price">Price</option>
              </select>
              <input
                type="number"
                min="1"
                max="100"
                className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                placeholder="Weight (%)"
                value={newCriteria.weight}
                onChange={(e) =>
                  setNewCriteria({ ...newCriteria, weight: e.target.value })
                }
              />
              <button
                onClick={() => addCriteria.mutate()}
                disabled={!newCriteria.title || !newCriteria.weight}
                className="px-3 bg-blue-600 text-white rounded-lg hover:bg-blue-500 disabled:opacity-50 flex items-center justify-center gap-1 text-sm font-medium"
              >
                <Plus size={16} /> Add
              </button>
            </div>
          </div>
        )}
        {!tender?.criteria?.length ? (
          <div className="p-8 text-center text-slate-400 text-sm">
            No criteria defined yet
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-5 py-3 text-left font-medium text-slate-600">
                  Criterion
                </th>
                <th className="px-5 py-3 text-left font-medium text-slate-600">
                  Type
                </th>
                <th className="px-5 py-3 text-right font-medium text-slate-600">
                  Weight
                </th>
                <th className="px-5 py-3 text-right font-medium text-slate-600">
                  Max Score
                </th>
                {isDraft && canManageMutableTender && (
                  <th className="px-5 py-3"></th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tender.criteria.map((c) => (
                <tr key={c.id}>
                  <td className="px-5 py-4 font-medium text-slate-800">
                    {c.title}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold ${c.type === "price" ? "bg-emerald-100 text-emerald-700" : "bg-blue-100 text-blue-700"}`}
                    >
                      {c.type}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right font-semibold text-slate-800">
                    {c.weight}%
                  </td>
                  <td className="px-5 py-4 text-right text-slate-500">
                    {c.max_score}
                  </td>
                  {isDraft && canManageMutableTender && (
                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => deleteCriteria.mutate(c.id)}
                        className="text-red-400 hover:text-red-600"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
