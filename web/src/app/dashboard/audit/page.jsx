"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useDebounce } from "@/hooks/useDebounce";
import { humanize } from "@/lib/utils";
import {
  ShieldCheck,
  Search,
  Filter,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
} from "lucide-react";

const ACTION_COLORS = {
  TENDER_CREATE: "text-blue-600 bg-blue-50 border-blue-100",
  TENDER_STATUS_CHANGE: "text-purple-600 bg-purple-50 border-purple-100",
  PLAN_CREATE: "text-emerald-600 bg-emerald-50 border-emerald-100",
  PLAN_STATUS_CHANGE: "text-emerald-700 bg-emerald-100 border-emerald-200",
  OFFER_CREATE: "text-orange-600 bg-orange-50 border-orange-100",
  OFFER_STATUS_CHANGE: "text-orange-700 bg-orange-100 border-orange-200",
  CONTRACT_CREATE: "text-teal-600 bg-teal-50 border-teal-100",
  CONTRACT_STATUS_CHANGE: "text-teal-700 bg-teal-100 border-teal-200",
  EVALUATION_SCORE: "text-indigo-600 bg-indigo-50 border-indigo-100",
  ONBOARDING_COMPLETE: "text-slate-600 bg-slate-100 border-slate-200",
};

const formatDate = (d) =>
  d
    ? new Date(d).toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

export default function AuditPage() {
  const [entityType, setEntityType] = useState("all");
  const [actionSearch, setActionSearch] = useState("");
  const debouncedSearch = useDebounce(actionSearch, 300);
  const [offset, setOffset] = useState(0);
  const [expanded, setExpanded] = useState(null);
  const limit = 25;

  const { data, isLoading, error } = useQuery({
    queryKey: ["audit", entityType, debouncedSearch, offset],
    queryFn: async () => {
      const p = new URLSearchParams({
        limit: String(limit),
        offset: String(offset),
      });
      if (entityType !== "all") p.set("entity_type", entityType);
      if (debouncedSearch) p.set("action", debouncedSearch);
      const res = await fetch(`/api/audit?${p}`);
      if (!res.ok) throw new Error("Failed to fetch audit log");
      return res.json();
    },
  });

  const logs = data?.items || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / limit);
  const currentPage = Math.floor(offset / limit) + 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-heading">Audit Trail</h1>
          <p className="page-subheading">
            Append-only immutable record of all system actions
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-lg font-medium shadow-sm">
          <ShieldCheck size={18} />
          GDPR-Compliant Log
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 section-card p-4">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            className="input-field pl-10"
            placeholder="Filter by exact action (e.g. TENDER_CREATE)..."
            value={actionSearch}
            onChange={(e) => {
              setActionSearch(e.target.value);
              setOffset(0);
            }}
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter size={18} className="text-slate-400" />
          <select
            className="input-field w-auto min-w-[160px]"
            value={entityType}
            onChange={(e) => {
              setEntityType(e.target.value);
              setOffset(0);
            }}
          >
            <option value="all">All Entities</option>
            {[
              "tender",
              "plan",
              "plan_item",
              "offer",
              "contract",
              "evaluation_score",
              "user",
            ].map((t) => (
              <option key={t} value={t}>
                {humanize(t)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
          <AlertTriangle size={18} />
          <span>Failed to load audit trail. Please try again.</span>
        </div>
      )}

      {/* Stats Row */}
      {total > 0 && !isLoading && (
        <div className="flex gap-4 text-sm text-slate-500 font-medium px-1">
          <span className="tabular-nums text-slate-700">{total.toLocaleString()} total entries</span>
          <span>·</span>
          <span>
            Page {currentPage} of {totalPages || 1}
          </span>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-2 stagger">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="skeleton h-16 animate-slide-up" />
          ))}
        </div>
      ) : logs.length === 0 ? (
        <div className="empty-state animate-scale-in">
          <ShieldCheck className="empty-state-icon" size={48} />
          <h3 className="empty-state-title">No audit entries found</h3>
          <p className="empty-state-desc">
            No system actions match your current filters.
          </p>
        </div>
      ) : (
        <div className="section-card animate-slide-up">
          <div className="space-y-3 p-3 dashboard-log-list">
            {logs.map((log) => {
              const colorClass = ACTION_COLORS[log.action] || "text-slate-600 bg-slate-100 border-slate-200";
              const isExpanded = expanded === log.id;

              return (
                <div
                  key={log.id}
                  className={`dashboard-log-item ${isExpanded ? "dashboard-log-item--expanded" : ""}`}
                >
                  <button
                    className="w-full text-left px-5 py-4 md:py-5 flex items-center gap-4 md:gap-5"
                    onClick={() => setExpanded(isExpanded ? null : log.id)}
                  >
                    <span
                      className={`dashboard-log-tag px-3 py-1.5 rounded-lg border text-[11px] font-bold shrink-0 font-mono tracking-wider ${colorClass}`}
                    >
                      {log.action}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 flex-wrap mb-1">
                        <span className="text-base text-slate-900 font-semibold truncate">
                          {log.user_email || "System Actor"}
                        </span>
                        {log.user_role && (
                          <span className="badge bg-slate-100 text-slate-600 border border-slate-200">
                            {humanize(log.user_role)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-sm text-slate-500 font-medium">
                        <span className="uppercase tracking-wider text-[11px]">{log.entity_type}</span>
                        <span className="text-slate-300">•</span>
                        <span className="font-mono text-slate-400 text-[12px]">{log.entity_id}</span>
                      </div>
                    </div>
                    <span className="text-sm font-medium text-slate-400 shrink-0 tabular-nums text-right">
                      {formatDate(log.timestamp)}
                    </span>
                    <div className="p-1.5 rounded-lg border border-slate-200 bg-slate-100 text-slate-500 shrink-0 ml-2 transition-transform duration-200">
                      {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="px-5 pb-5 pt-1 grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in">
                      {log.old_values && (
                        <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-4">
                          <div className="text-[11px] font-bold text-slate-500 mb-2 uppercase tracking-wider flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-red-400" />
                            Previous State
                          </div>
                          <pre className="text-[12px] leading-6 bg-[#1e293b] rounded-xl p-4 overflow-x-auto text-red-200 font-mono shadow-inner border border-slate-800">
                            {JSON.stringify(
                              typeof log.old_values === "string"
                                ? JSON.parse(log.old_values)
                                : log.old_values,
                              null,
                              2,
                            )}
                          </pre>
                        </div>
                      )}
                      {log.new_values && (
                        <div className={`${!log.old_values ? "md:col-span-2" : ""} rounded-xl border border-slate-200/90 bg-slate-50/70 p-4`}>
                          <div className="text-[11px] font-bold text-slate-500 mb-2 uppercase tracking-wider flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-emerald-400" />
                            New State
                          </div>
                          <pre className="text-[12px] leading-6 bg-[#1e293b] rounded-xl p-4 overflow-x-auto text-emerald-200 font-mono shadow-inner border border-slate-800">
                            {JSON.stringify(
                              typeof log.new_values === "string"
                                ? JSON.parse(log.new_values)
                                : log.new_values,
                              null,
                              2,
                            )}
                          </pre>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Pagination */}
      {total > limit && (
        <div className="flex items-center justify-between mt-6">
          <button
            onClick={() => setOffset(Math.max(0, offset - limit))}
            disabled={offset === 0}
            className="btn-secondary"
          >
            Previous
          </button>
          <span className="text-sm font-medium text-slate-500 tabular-nums">
            {offset + 1} - {Math.min(offset + limit, total)} of {total}
          </span>
          <button
            onClick={() => setOffset(offset + limit)}
            disabled={offset + limit >= total}
            className="btn-secondary"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
