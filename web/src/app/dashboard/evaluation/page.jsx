"use client";
import { useQuery } from "@tanstack/react-query";
import useUser from "@/utils/useUser";
import { formatCurrency, formatDate, humanize } from "@/lib/utils";
import { ClipboardCheck, ChevronRight, Clock, AlertTriangle } from "lucide-react";

const STATUS_STYLES = {
  submission_closed: "bg-orange-100 text-orange-700",
  under_evaluation: "bg-purple-100 text-purple-700",
  awarded: "bg-teal-100 text-teal-700",
};

export default function EvaluationPage() {
  const { data: user } = useUser();

  const { data, isLoading, error } = useQuery({
    queryKey: ["evaluation-tenders"],
    queryFn: async () => {
      const res = await fetch("/api/tenders?status=under_evaluation");
      if (!res.ok) throw new Error("Failed to fetch");
      const d = await res.json();
      // Also fetch submission_closed tenders
      const res2 = await fetch("/api/tenders?status=submission_closed");
      const d2 = res2.ok ? await res2.json() : { items: [] };
      return { items: [...(d.items || []), ...(d2.items || [])] };
    },
  });

  const tenders = data?.items || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-heading">Evaluation Centre</h1>
        <p className="page-subheading">
          Tenders requiring evaluation and scoring
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 stagger">
        {[
          {
            label: "Awaiting Evaluation",
            value: tenders.filter((t) => t.status === "submission_closed").length,
            color: "text-orange-600",
            bg: "bg-orange-50",
          },
          {
            label: "Under Evaluation",
            value: tenders.filter((t) => t.status === "under_evaluation").length,
            color: "text-purple-600",
            bg: "bg-purple-50",
          },
          {
            label: "Total Tenders",
            value: tenders.length,
            color: "text-blue-600",
            bg: "bg-blue-50",
          },
        ].map((s) => (
          <div
            key={s.label}
            className="kpi-card animate-slide-up flex flex-col justify-center"
          >
            <div className="flex items-center gap-4">
              <div
                className={`text-2xl font-bold ${s.color} ${s.bg} w-12 h-12 rounded-xl flex items-center justify-center shrink-0`}
              >
                {s.value}
              </div>
              <div className="text-sm font-semibold text-slate-600 uppercase tracking-wide">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
          <AlertTriangle size={18} />
          <span>Failed to load evaluation tasks. Please try again.</span>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3 stagger">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-24 animate-slide-up" />
          ))}
        </div>
      ) : tenders.length === 0 ? (
        <div className="empty-state animate-scale-in">
          <ClipboardCheck className="empty-state-icon" size={48} />
          <h3 className="empty-state-title">
            No tenders awaiting evaluation
          </h3>
          <p className="empty-state-desc">
            Tenders will appear here when submissions have closed and evaluation
            begins.
          </p>
        </div>
      ) : (
        <div className="space-y-3 stagger">
          {tenders.map((tender) => (
            <a
              key={tender.id}
              href={`/dashboard/tenders/${tender.id}/evaluate`}
              className="card-interactive block animate-slide-up"
            >
              <div className="p-5">
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 flex-wrap mb-2">
                      <span
                        className={`badge ${STATUS_STYLES[tender.status] || "bg-slate-100 text-slate-600"}`}
                      >
                        {humanize(tender.status)}
                      </span>
                      <span className="text-xs font-mono text-slate-400">
                        {tender.reference_number}
                      </span>
                    </div>
                    <div className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors truncate">
                      {tender.title}
                    </div>
                    <div className="text-sm text-slate-500 mt-1 truncate">
                      <span className="font-medium text-slate-700">{tender.org_name}</span>
                    </div>
                    <div className="flex items-center gap-4 mt-2 text-xs font-medium text-slate-500">
                      <div className="flex items-center gap-1">
                        <span className="uppercase text-[10px] text-slate-400 font-semibold tracking-wider">Value:</span>
                        <span className="text-slate-700 tabular-nums">{formatCurrency(tender.estimated_value)}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock size={12} className="text-slate-400" />
                        <span className="text-slate-700">Deadline: {formatDate(tender.submission_deadline)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end justify-center gap-2 shrink-0">
                    <span className="text-xs text-blue-600 font-medium bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-100 flex items-center gap-1 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                      Open Scoring <ChevronRight size={14} />
                    </span>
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
