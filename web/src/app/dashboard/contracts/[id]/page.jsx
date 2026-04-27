"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import useUser from "@/utils/useUser";
import {
  ArrowLeft,
  Plus,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from "lucide-react";

const STATUS_STYLES = {
  draft: "bg-slate-100 text-slate-600",
  signed: "bg-blue-100 text-blue-700",
  active: "bg-emerald-100 text-emerald-700",
  completed: "bg-slate-200 text-slate-600",
  suspended: "bg-orange-100 text-orange-700",
  terminated: "bg-red-100 text-red-600",
};

const MILESTONE_STATUS_STYLES = {
  pending: "bg-slate-100 text-slate-600",
  in_progress: "bg-blue-100 text-blue-700",
  completed: "bg-emerald-100 text-emerald-700",
  overdue: "bg-red-100 text-red-600",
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
      })
    : "—";

export default function ContractDetailPage({ params }) {
  const { data: user } = useUser();
  const qc = useQueryClient();
  const [newMilestone, setNewMilestone] = useState({
    title: "",
    due_date: "",
    milestone_value: "",
  });
  const [actionError, setActionError] = useState(null);

  const { data: contract, isLoading } = useQuery({
    queryKey: ["contract", params.id],
    queryFn: async () => {
      const res = await fetch(`/api/contracts/${params.id}`);
      if (!res.ok) throw new Error("Failed to fetch contract");
      return res.json();
    },
  });

  const transition = useMutation({
    mutationFn: async (action) => {
      const res = await fetch(`/api/contracts/${params.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["contract", params.id] });
      setActionError(null);
    },
    onError: (e) => setActionError(e.message),
  });

  const addMilestone = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/contracts/${params.id}/milestones`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newMilestone.title,
          due_date: newMilestone.due_date || null,
          milestone_value: newMilestone.milestone_value
            ? parseFloat(newMilestone.milestone_value)
            : null,
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["contract", params.id] });
      setNewMilestone({ title: "", due_date: "", milestone_value: "" });
    },
  });

  const updateMilestone = useMutation({
    mutationFn: async ({ milestoneId, status }) => {
      await fetch(
        `/api/contracts/${params.id}/milestones?milestone_id=${milestoneId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status,
            completion_date:
              status === "completed" ? new Date().toISOString() : null,
          }),
        },
      );
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["contract", params.id] }),
  });

  const canManage = [
    "admin",
    "procurement_officer",
    "contract_manager",
  ].includes(user?.role);

  const contractActions = {
    draft: [
      {
        label: "Sign Contract",
        action: "sign",
        color: "bg-blue-600 hover:bg-blue-500",
      },
    ],
    signed: [
      {
        label: "Activate",
        action: "activate",
        color: "bg-emerald-600 hover:bg-emerald-500",
      },
    ],
    active: [
      {
        label: "Mark Complete",
        action: "complete",
        color: "bg-slate-600 hover:bg-slate-500",
      },
      {
        label: "Suspend",
        action: "suspend",
        color: "bg-orange-600 hover:bg-orange-500",
      },
    ],
    suspended: [
      {
        label: "Resume",
        action: "resume",
        color: "bg-emerald-600 hover:bg-emerald-500",
      },
      {
        label: "Terminate",
        action: "terminate",
        color: "bg-red-600 hover:bg-red-500",
      },
    ],
  };

  const actions = (contractActions[contract?.status] || []).filter(
    () => canManage,
  );

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-32 bg-slate-100 rounded-xl" />
        ))}
      </div>
    );
  }

  const milestones = contract?.milestones || [];
  const completed = milestones.filter((m) => m.status === "completed").length;
  const progress =
    milestones.length > 0 ? (completed / milestones.length) * 100 : 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-start gap-4">
        <a
          href="/dashboard/contracts"
          className="p-2 rounded-lg hover:bg-slate-100 transition-colors mt-1"
        >
          <ArrowLeft size={20} className="text-slate-600" />
        </a>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap mb-1">
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_STYLES[contract?.status] || ""}`}
            >
              {contract?.status}
            </span>
            <span className="text-xs font-mono text-slate-400">
              {contract?.reference_number}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            {contract?.tender_title}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Supplier: {contract?.supplier_name}
          </p>
        </div>
      </div>

      {actionError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
          {actionError}
        </div>
      )}

      {/* Meta cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Contract Value", value: formatCurrency(contract?.value) },
          { label: "Start Date", value: formatDate(contract?.start_date) },
          { label: "End Date", value: formatDate(contract?.end_date) },
          { label: "Sign Date", value: formatDate(contract?.sign_date) },
        ].map((m) => (
          <div
            key={m.label}
            className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm"
          >
            <div className="text-xs text-slate-500 mb-1">{m.label}</div>
            <div className="font-semibold text-slate-900 text-sm">
              {m.value}
            </div>
          </div>
        ))}
      </div>

      {/* Actions */}
      {actions.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <h2 className="font-semibold text-slate-900 mb-4">
            Contract Actions
          </h2>
          <div className="flex flex-wrap gap-3">
            {actions.map((a) => (
              <button
                key={a.action}
                onClick={() => transition.mutate(a.action)}
                disabled={transition.isPending}
                className={`px-4 py-2 ${a.color} text-white rounded-lg text-sm font-medium disabled:opacity-50 transition-colors`}
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Milestones */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-slate-900">
              Contract Milestones
            </h2>
            <span className="text-sm text-slate-500">
              {completed}/{milestones.length} completed
            </span>
          </div>
          {milestones.length > 0 && (
            <div className="w-full bg-slate-100 rounded-full h-2">
              <div
                className="bg-emerald-500 h-2 rounded-full transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}
        </div>

        {canManage && (
          <div className="p-5 border-b border-slate-100 bg-slate-50">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                className="sm:col-span-2 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                placeholder="Milestone title"
                value={newMilestone.title}
                onChange={(e) =>
                  setNewMilestone({ ...newMilestone, title: e.target.value })
                }
              />
              <input
                type="date"
                className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                value={newMilestone.due_date}
                onChange={(e) =>
                  setNewMilestone({ ...newMilestone, due_date: e.target.value })
                }
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  min="0"
                  className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  placeholder="Value (€)"
                  value={newMilestone.milestone_value}
                  onChange={(e) =>
                    setNewMilestone({
                      ...newMilestone,
                      milestone_value: e.target.value,
                    })
                  }
                />
                <button
                  onClick={() => addMilestone.mutate()}
                  disabled={!newMilestone.title || addMilestone.isPending}
                  className="px-3 bg-blue-600 text-white rounded-lg hover:bg-blue-500 disabled:opacity-50"
                >
                  <Plus size={18} />
                </button>
              </div>
            </div>
          </div>
        )}

        {milestones.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-sm">
            No milestones added yet
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {milestones.map((m, idx) => (
              <div key={m.id} className="p-5 flex items-center gap-4">
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${m.status === "completed" ? "bg-emerald-500" : m.status === "overdue" ? "bg-red-400" : "bg-slate-200"}`}
                >
                  {m.status === "completed" ? (
                    <CheckCircle2 size={14} className="text-white" />
                  ) : m.status === "overdue" ? (
                    <AlertTriangle size={12} className="text-white" />
                  ) : (
                    <Clock size={12} className="text-white" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="font-medium text-slate-800">{m.title}</div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    Due: {formatDate(m.due_date)}{" "}
                    {m.milestone_value
                      ? `· ${formatCurrency(m.milestone_value)}`
                      : ""}
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-semibold ${MILESTONE_STATUS_STYLES[m.status] || ""}`}
                >
                  {m.status.replace("_", " ")}
                </span>
                {canManage && m.status !== "completed" && (
                  <button
                    onClick={() =>
                      updateMilestone.mutate({
                        milestoneId: m.id,
                        status: "completed",
                      })
                    }
                    className="text-xs px-3 py-1 bg-emerald-50 text-emerald-600 border border-emerald-200 rounded-lg hover:bg-emerald-100"
                  >
                    Mark Done
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
