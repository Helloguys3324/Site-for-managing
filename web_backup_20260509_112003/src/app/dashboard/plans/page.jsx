"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import useUser from "@/utils/useUser";
import { useDebounce } from "@/hooks/useDebounce";
import { formatCurrency, humanize } from "@/lib/utils";
import { MANAGER_ROLES } from "@/lib/constants";
import {
  Plus,
  FileText,
  ChevronRight,
  Search,
  Filter,
  AlertTriangle,
} from "lucide-react";

const STATUS_STYLES = {
  draft: "bg-slate-100 text-slate-600",
  pending_approval: "bg-yellow-100 text-yellow-700",
  approved: "bg-blue-100 text-blue-700",
  active: "bg-emerald-100 text-emerald-700",
  closed: "bg-slate-200 text-slate-500",
  rejected: "bg-red-100 text-red-600",
};

export default function PlansPage() {
  const { data: user } = useUser();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading, error } = useQuery({
    queryKey: ["plans", debouncedSearch, statusFilter],
    queryFn: async () => {
      const p = new URLSearchParams();
      if (debouncedSearch) p.set("search", debouncedSearch);
      if (statusFilter !== "all") p.set("status", statusFilter);
      const res = await fetch(`/api/plans?${p}`);
      if (!res.ok) throw new Error("Failed to fetch plans");
      return res.json();
    },
  });

  const canManage = MANAGER_ROLES.includes(user?.role);
  const plans = data?.items || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-heading">
            Procurement Plans
          </h1>
          <p className="page-subheading">
            Manage annual procurement plans and budget items
          </p>
        </div>
        {canManage && (
          <a href="/dashboard/plans/new" className="btn-primary">
            <Plus size={16} /> New Plan
          </a>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 section-card p-4">
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            className="input-field pl-9"
            placeholder="Search plans by title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input-field w-auto min-w-[160px]"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Statuses</option>
          {[
            "draft",
            "pending_approval",
            "approved",
            "active",
            "closed",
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
          <span>Failed to load plans. Please try again.</span>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3 stagger">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-24 animate-slide-up" />
          ))}
        </div>
      ) : plans.length === 0 ? (
        <div className="empty-state animate-scale-in">
          <FileText className="empty-state-icon" size={48} />
          <p className="empty-state-title">No plans found</p>
          <p className="empty-state-desc">
            {search || statusFilter !== "all"
              ? "Adjust your filters or search terms to find what you're looking for."
              : canManage
                ? "Create your first procurement plan to get started."
                : "No plans available yet."}
          </p>
        </div>
      ) : (
        <div className="space-y-3 stagger">
          {plans.map((plan) => (
            <a
              key={plan.id}
              href={`/dashboard/plans/${plan.id}`}
              className="card-interactive block animate-slide-up"
            >
              <div className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2 flex-wrap">
                      <span
                        className={`badge ${STATUS_STYLES[plan.status] || "bg-slate-100 text-slate-600"}`}
                      >
                        {humanize(plan.status)}
                      </span>
                      <span className="text-xs text-slate-400">
                        Year {plan.year}
                      </span>
                      <span className="text-xs text-slate-400">
                        · {plan.items_count} items
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors truncate">
                      {plan.title}
                    </h3>
                    <p className="text-sm text-slate-500 mt-1 truncate">{plan.org_name}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-lg font-bold text-slate-900 tabular-nums">
                      {formatCurrency(plan.total_estimated_value)}
                    </div>
                    <div className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                      Estimated Value
                    </div>
                    <ChevronRight
                      size={18}
                      className="ml-auto mt-2 text-slate-300 group-hover:text-blue-400 transition-colors"
                    />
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
