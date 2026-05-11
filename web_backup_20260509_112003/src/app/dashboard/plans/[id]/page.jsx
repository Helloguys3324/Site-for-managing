"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import useUser from "@/utils/useUser";
import {
  ArrowLeft,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  Clock,
  ChevronRight,
} from "lucide-react";

const STATUS_STYLES = {
  draft: "bg-slate-100 text-slate-600",
  pending_approval: "bg-yellow-100 text-yellow-700",
  approved: "bg-blue-100 text-blue-700",
  active: "bg-emerald-100 text-emerald-700",
  closed: "bg-slate-200 text-slate-500",
  rejected: "bg-red-100 text-red-600",
};

const formatCurrency = (v) =>
  new Intl.NumberFormat("en-EU", { style: "currency", currency: "EUR" }).format(
    v || 0,
  );

export default function PlanDetailPage({ params }) {
  const { data: user } = useUser();
  const qc = useQueryClient();
  const [newItem, setNewItem] = useState({
    title: "",
    cpv_code: "",
    estimated_value: "",
  });
  const [itemError, setItemError] = useState(null);
  const [actionError, setActionError] = useState(null);

  const { data: plan, isLoading } = useQuery({
    queryKey: ["plan", params.id],
    queryFn: async () => {
      const res = await fetch(`/api/plans/${params.id}`);
      if (!res.ok) throw new Error("Failed to fetch plan");
      return res.json();
    },
  });

  const transition = useMutation({
    mutationFn: async (action) => {
      const res = await fetch(`/api/plans/${params.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "Action failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["plan", params.id] });
      setActionError(null);
    },
    onError: (e) => setActionError(e.message),
  });

  const addItem = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/plans/${params.id}/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newItem.title,
          cpv_code: newItem.cpv_code,
          estimated_value: parseFloat(newItem.estimated_value),
        }),
      });
      if (!res.ok)
        throw new Error((await res.json()).error || "Failed to add item");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["plan", params.id] });
      setNewItem({ title: "", cpv_code: "", estimated_value: "" });
      setItemError(null);
    },
    onError: (e) => setItemError(e.message),
  });

  const deleteItem = useMutation({
    mutationFn: async (itemId) => {
      const res = await fetch(
        `/api/plans/${params.id}/items?item_id=${itemId}`,
        { method: "DELETE" },
      );
      if (!res.ok) throw new Error("Failed to delete item");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["plan", params.id] }),
  });

  const canManage = ["admin", "procurement_officer"].includes(user?.role);
  const canApprove = user?.role === "admin";

  const actions = [];
  if (plan?.status === "draft" && canManage)
    actions.push({
      label: "Submit for Approval",
      action: "submit",
      color: "bg-blue-600 hover:bg-blue-500",
    });
  if (plan?.status === "pending_approval" && canApprove) {
    actions.push({
      label: "Approve",
      action: "approve",
      color: "bg-emerald-600 hover:bg-emerald-500",
    });
    actions.push({
      label: "Reject",
      action: "reject",
      color: "bg-red-600 hover:bg-red-500",
    });
  }
  if (plan?.status === "approved" && canManage)
    actions.push({
      label: "Activate",
      action: "activate",
      color: "bg-blue-600 hover:bg-blue-500",
    });
  if (plan?.status === "rejected" && canManage)
    actions.push({
      label: "Reopen as Draft",
      action: "reopen",
      color: "bg-slate-600 hover:bg-slate-500",
    });
  if (plan?.status === "active" && canManage)
    actions.push({
      label: "Close Plan",
      action: "close",
      color: "bg-slate-600 hover:bg-slate-500",
    });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 bg-slate-100 rounded w-48" />
        <div className="h-40 bg-slate-100 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <a
          href="/dashboard/plans"
          className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
        >
          <ArrowLeft size={20} className="text-slate-600" />
        </a>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold text-slate-900">{plan?.title}</h1>
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_STYLES[plan?.status] || ""}`}
            >
              {plan?.status?.replace("_", " ")}
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            {plan?.org_name} · Year {plan?.year}
          </p>
        </div>
      </div>

      {actionError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
          {actionError}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <div className="text-sm text-slate-500">Total Estimated Value</div>
          <div className="text-xl font-bold text-slate-900 mt-1">
            {formatCurrency(plan?.total_estimated_value)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <div className="text-sm text-slate-500">Plan Items</div>
          <div className="text-xl font-bold text-slate-900 mt-1">
            {plan?.items?.length || 0} items
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <div className="text-sm text-slate-500">Fiscal Year</div>
          <div className="text-xl font-bold text-slate-900 mt-1">
            {plan?.year}
          </div>
        </div>
      </div>

      {/* Actions */}
      {actions.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <h2 className="font-semibold text-slate-900 mb-4">Actions</h2>
          <div className="flex flex-wrap gap-3">
            {actions.map((a) => (
              <button
                key={a.action}
                onClick={() => transition.mutate(a.action)}
                disabled={transition.isPending}
                className={`px-4 py-2 ${a.color} text-white rounded-lg text-sm font-medium disabled:opacity-50 transition-colors`}
              >
                {transition.isPending ? "Processing..." : a.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Plan Items */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h2 className="font-semibold text-slate-900">Plan Items</h2>
        </div>

        {plan?.status === "draft" && canManage && (
          <div className="p-5 border-b border-slate-100 bg-slate-50">
            {itemError && (
              <div className="mb-3 text-sm text-red-600">{itemError}</div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                className="col-span-1 sm:col-span-2 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                placeholder="Item description"
                value={newItem.title}
                onChange={(e) =>
                  setNewItem({ ...newItem, title: e.target.value })
                }
              />
              <input
                className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                placeholder="CPV Code"
                value={newItem.cpv_code}
                onChange={(e) =>
                  setNewItem({ ...newItem, cpv_code: e.target.value })
                }
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  min="0"
                  className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  placeholder="Value (€)"
                  value={newItem.estimated_value}
                  onChange={(e) =>
                    setNewItem({ ...newItem, estimated_value: e.target.value })
                  }
                />
                <button
                  onClick={() => addItem.mutate()}
                  disabled={addItem.isPending}
                  className="px-3 bg-blue-600 text-white rounded-lg hover:bg-blue-500 transition-colors"
                >
                  <Plus size={18} />
                </button>
              </div>
            </div>
          </div>
        )}

        {plan?.items?.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-sm">
            No items added yet
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-5 py-3 text-left font-medium text-slate-600">
                  Description
                </th>
                <th className="px-5 py-3 text-left font-medium text-slate-600">
                  CPV Code
                </th>
                <th className="px-5 py-3 text-right font-medium text-slate-600">
                  Est. Value
                </th>
                {canManage && plan?.status === "draft" && (
                  <th className="px-5 py-3"></th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {plan?.items?.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="px-5 py-4 text-slate-800 font-medium">
                    {item.title}
                  </td>
                  <td className="px-5 py-4 text-slate-500 font-mono text-xs">
                    {item.cpv_code}
                  </td>
                  <td className="px-5 py-4 text-right font-semibold text-slate-800">
                    {formatCurrency(item.estimated_value)}
                  </td>
                  {canManage && plan?.status === "draft" && (
                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => deleteItem.mutate(item.id)}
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
