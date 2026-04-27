"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import useUser from "@/utils/useUser";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Send,
  XCircle,
  FileText,
  Euro,
  Calendar,
  AlertCircle,
  Info,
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

export default function OfferDetailPage({ params }) {
  const { data: user } = useUser();
  const qc = useQueryClient();
  const [newItem, setNewItem] = useState({
    description: "",
    unit_price: "",
    quantity: "1",
  });
  const [totalPrice, setTotalPrice] = useState("");
  const [actionError, setActionError] = useState(null);

  const { data: offer, isLoading } = useQuery({
    queryKey: ["offer", params.id],
    queryFn: async () => {
      const res = await fetch(`/api/offers/${params.id}`);
      if (!res.ok) throw new Error("Failed to fetch offer");
      return res.json();
    },
  });

  const updateOfferPrice = useMutation({
    mutationFn: async (price) => {
      const res = await fetch(`/api/offers/${params.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ total_price: parseFloat(price) }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["offer", params.id] }),
    onError: (e) => setActionError(e.message),
  });

  const transition = useMutation({
    mutationFn: async (action) => {
      const res = await fetch(`/api/offers/${params.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["offer", params.id] });
      qc.invalidateQueries({ queryKey: ["offers"] });
      setActionError(null);
    },
    onError: (e) => setActionError(e.message),
  });

  const addItem = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/offer-items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          offer_id: params.id,
          description: newItem.description,
          unit_price: parseFloat(newItem.unit_price),
          quantity: parseFloat(newItem.quantity) || 1,
        }),
      });
      if (!res.ok)
        throw new Error((await res.json()).error || "Failed to add item");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["offer", params.id] });
      setNewItem({ description: "", unit_price: "", quantity: "1" });
    },
    onError: (e) => setActionError(e.message),
  });

  const isBidder = user?.role === "bidder";
  const isDraft = offer?.status === "draft";
  const canEdit = isBidder && isDraft;
  const isDeadlinePassed =
    offer?.submission_deadline &&
    new Date(offer.submission_deadline) < new Date();

  const items = offer?.items || [];
  const computedTotal = items.reduce(
    (s, i) => s + parseFloat(i.unit_price || 0) * parseFloat(i.quantity || 1),
    0,
  );

  if (isLoading) {
    return (
      <div className="space-y-4 max-w-4xl mx-auto">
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
          href="/dashboard/offers"
          className="p-2 rounded-lg hover:bg-slate-100 transition-colors mt-1"
        >
          <ArrowLeft size={20} className="text-slate-600" />
        </a>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap mb-1">
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_STYLES[offer?.status] || "bg-slate-100 text-slate-600"}`}
            >
              {offer?.status?.replace(/_/g, " ")}
            </span>
            <span className="text-xs font-mono text-slate-400">
              {offer?.reference_number}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            {offer?.tender_title}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Tender ref: <span className="font-mono">{offer?.tender_ref}</span>
          </p>
        </div>
      </div>

      {actionError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm flex items-center gap-2">
          <AlertCircle size={16} /> {actionError}
        </div>
      )}

      {isDeadlinePassed && isDraft && (
        <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg text-orange-700 text-sm flex items-center gap-2">
          <AlertCircle size={16} /> The submission deadline has passed. This
          offer can no longer be submitted.
        </div>
      )}

      {/* Meta cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Total Price",
            value: formatCurrency(offer?.total_price),
            icon: Euro,
          },
          {
            label: "Tender Deadline",
            value: formatDate(offer?.submission_deadline),
            icon: Calendar,
          },
          {
            label: "Submitted At",
            value: formatDate(offer?.submitted_at),
            icon: FileText,
          },
          {
            label: "Bidder",
            value: offer?.bidder_org_name || "Your org",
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
            <div className="font-semibold text-slate-900 text-sm truncate">
              {m.value}
            </div>
          </div>
        ))}
      </div>

      {/* Actions */}
      {isBidder && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <h2 className="font-semibold text-slate-900 mb-4">Actions</h2>
          <div className="flex gap-3 flex-wrap">
            {isDraft && !isDeadlinePassed && (
              <button
                onClick={() => transition.mutate("submit")}
                disabled={transition.isPending}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-500 disabled:opacity-50"
              >
                <Send size={16} /> Submit Offer
              </button>
            )}
            {offer?.status === "submitted" && (
              <button
                onClick={() => transition.mutate("withdraw")}
                disabled={transition.isPending}
                className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 border border-red-200 rounded-lg text-sm font-medium hover:bg-red-100 disabled:opacity-50"
              >
                <XCircle size={16} /> Withdraw Offer
              </button>
            )}
            {isDraft && (
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-40"
                  placeholder="Set total price (€)"
                  value={totalPrice}
                  onChange={(e) => setTotalPrice(e.target.value)}
                />
                <button
                  onClick={() => updateOfferPrice.mutate(totalPrice)}
                  disabled={!totalPrice || updateOfferPrice.isPending}
                  className="px-3 py-2 bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-sm font-medium hover:bg-slate-200 disabled:opacity-50"
                >
                  Set Price
                </button>
              </div>
            )}
          </div>
          <div className="mt-4 p-3 bg-slate-50 border border-slate-100 rounded-lg flex items-start gap-2 text-xs text-slate-600">
            <Info size={14} className="shrink-0 mt-0.5" />
            All offer submissions are logged with timestamp and are immutable
            once submitted (GDPR-compliant audit trail).
          </div>
        </div>
      )}

      {/* Line Items */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Offer Line Items</h2>
          {computedTotal > 0 && (
            <span className="text-sm font-bold text-slate-900">
              {formatCurrency(computedTotal)}
            </span>
          )}
        </div>

        {canEdit && (
          <div className="p-5 border-b border-slate-100 bg-slate-50">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                className="sm:col-span-2 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                placeholder="Description *"
                value={newItem.description}
                onChange={(e) =>
                  setNewItem({ ...newItem, description: e.target.value })
                }
              />
              <input
                type="number"
                min="0"
                step="0.01"
                className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                placeholder="Unit price (€) *"
                value={newItem.unit_price}
                onChange={(e) =>
                  setNewItem({ ...newItem, unit_price: e.target.value })
                }
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  min="1"
                  className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  placeholder="Qty"
                  value={newItem.quantity}
                  onChange={(e) =>
                    setNewItem({ ...newItem, quantity: e.target.value })
                  }
                />
                <button
                  onClick={() => addItem.mutate()}
                  disabled={
                    !newItem.description ||
                    !newItem.unit_price ||
                    addItem.isPending
                  }
                  className="px-3 bg-blue-600 text-white rounded-lg hover:bg-blue-500 disabled:opacity-50"
                >
                  <Plus size={18} />
                </button>
              </div>
            </div>
          </div>
        )}

        {items.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-sm">
            No line items yet{canEdit ? " — add items above" : ""}
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-5 py-3 text-left font-medium text-slate-600">
                  Description
                </th>
                <th className="px-5 py-3 text-right font-medium text-slate-600">
                  Unit Price
                </th>
                <th className="px-5 py-3 text-right font-medium text-slate-600">
                  Qty
                </th>
                <th className="px-5 py-3 text-right font-medium text-slate-600">
                  Total
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="px-5 py-4 text-slate-800">
                    {item.description}
                  </td>
                  <td className="px-5 py-4 text-right text-slate-600">
                    {formatCurrency(item.unit_price)}
                  </td>
                  <td className="px-5 py-4 text-right text-slate-600">
                    {item.quantity}
                  </td>
                  <td className="px-5 py-4 text-right font-semibold text-slate-900">
                    {formatCurrency(
                      parseFloat(item.unit_price) * parseFloat(item.quantity),
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50 border-t border-slate-200">
              <tr>
                <td
                  colSpan={3}
                  className="px-5 py-3 font-semibold text-slate-700"
                >
                  Total
                </td>
                <td className="px-5 py-3 text-right font-bold text-slate-900">
                  {formatCurrency(computedTotal)}
                </td>
              </tr>
            </tfoot>
          </table>
        )}
      </div>
    </div>
  );
}
