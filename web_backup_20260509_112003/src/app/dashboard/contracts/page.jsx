"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import useUser from "@/utils/useUser";
import { formatCurrency, formatDate, humanize } from "@/lib/utils";
import { FileSignature, ChevronRight, Filter, AlertTriangle } from "lucide-react";

const STATUS_STYLES = {
  draft: "bg-slate-100 text-slate-600",
  signed: "bg-blue-100 text-blue-700",
  active: "bg-emerald-100 text-emerald-700",
  completed: "bg-slate-200 text-slate-600",
  suspended: "bg-orange-100 text-orange-700",
  terminated: "bg-red-100 text-red-600",
};

export default function ContractsPage() {
  const { data: user } = useUser();
  const [statusFilter, setStatusFilter] = useState("all");

  const { data, isLoading, error } = useQuery({
    queryKey: ["contracts", statusFilter],
    queryFn: async () => {
      const p = new URLSearchParams();
      if (statusFilter !== "all") p.set("status", statusFilter);
      const res = await fetch(`/api/contracts?${p}`);
      if (!res.ok) throw new Error("Failed to fetch contracts");
      return res.json();
    },
  });

  const contracts = data?.items || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-heading">Contracts</h1>
          <p className="page-subheading">
            Manage procurement contracts and milestones
          </p>
        </div>
      </div>

      <div className="section-card p-4 flex items-center gap-3">
        <Filter size={16} className="text-slate-400" />
        <select
          className="input-field w-full sm:w-auto min-w-[200px]"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Statuses</option>
          {[
            "draft",
            "signed",
            "active",
            "completed",
            "suspended",
            "terminated",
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
          <span>Failed to load contracts. Please try again.</span>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3 stagger">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-28 animate-slide-up" />
          ))}
        </div>
      ) : contracts.length === 0 ? (
        <div className="empty-state animate-scale-in">
          <FileSignature className="empty-state-icon" size={48} />
          <h3 className="empty-state-title">No contracts found</h3>
          <p className="empty-state-desc">
            {statusFilter !== "all" 
              ? "No contracts match your filter." 
              : "Contracts are generated after a tender is awarded."}
          </p>
        </div>
      ) : (
        <div className="space-y-3 stagger">
          {contracts.map((contract) => (
            <a
              key={contract.id}
              href={`/dashboard/contracts/${contract.id}`}
              className="card-interactive block animate-slide-up"
            >
              <div className="p-5">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 flex-wrap mb-2">
                      <span className={`badge ${STATUS_STYLES[contract.status] || "bg-slate-100 text-slate-600"}`}>
                        {humanize(contract.status)}
                      </span>
                      <span className="text-xs font-mono text-slate-400">
                        {contract.reference_number}
                      </span>
                    </div>
                    <div className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors truncate">
                      {contract.tender_title}
                    </div>
                    <div className="text-sm text-slate-500 mt-1 truncate">
                      Supplier: <span className="font-medium text-slate-700">{contract.supplier_name}</span>
                    </div>
                    <div className="flex items-center gap-4 mt-2 text-xs font-medium text-slate-500">
                      <div className="bg-slate-50 px-2 py-1 rounded-md border border-slate-100">
                        Start: <span className="text-slate-700">{formatDate(contract.start_date)}</span>
                      </div>
                      <div className="bg-slate-50 px-2 py-1 rounded-md border border-slate-100">
                        End: <span className="text-slate-700">{formatDate(contract.end_date)}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="text-right flex flex-col items-end gap-3 shrink-0">
                    <div>
                      <div className="text-lg font-bold text-slate-900 tabular-nums">
                        {formatCurrency(contract.value)}
                      </div>
                      <div className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mt-0.5">
                        Contract Value
                      </div>
                    </div>
                    <div className="p-1.5 rounded-lg bg-slate-50 text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-600 transition-all mt-auto">
                      <ChevronRight size={18} />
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
