import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import useUser from "@/utils/useUser";
import { useDebounce } from "@/hooks/useDebounce";
import { formatCurrency, formatDate, formatRelativeTime, daysUntil, humanize } from "@/lib/utils";
import { TENDER_STATUSES, STATUS_BADGE_CLASSES, MANAGER_ROLES } from "@/lib/constants";
import { getNextStatuses } from "@/lib/workflow";
import { motion } from "motion/react";
import {
  Search,
  Filter,
  Plus,
  Gavel,
  Clock,
  ChevronRight,
  Loader2,
  AlertTriangle,
  TrendingUp,
  Calendar,
} from "lucide-react";

function TendersPage() {
  const { data: user } = useUser();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const debouncedSearch = useDebounce(searchTerm, 300);

  const { data, isLoading, error } = useQuery({
    queryKey: ["tenders", debouncedSearch, statusFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.append("status", statusFilter);
      if (debouncedSearch) params.append("search", debouncedSearch);
      const response = await fetch(`/api/tenders?${params.toString()}`);
      if (!response.ok) throw new Error("Failed to fetch tenders");
      return response.json();
    },
  });

  const tenders = data?.items || [];

  // Quick stats from loaded data
  const stats = useMemo(() => {
    if (!tenders.length) return null;
    return {
      total: tenders.length,
      open: tenders.filter((t) => t.status === "submission_open").length,
      evaluating: tenders.filter((t) => t.status === "under_evaluation").length,
    };
  }, [tenders]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-heading">Tenders</h1>
          <p className="page-subheading">
            View and manage procurement opportunities.
          </p>
        </div>
        {MANAGER_ROLES.includes(user?.role) && (
          <a href="/dashboard/tenders/new" className="btn-primary">
            <Plus size={18} /> Publish New Tender
          </a>
        )}
      </div>

      {/* Quick stats */}
      {stats && (
        <div className="grid grid-cols-3 gap-3 stagger">
          {[
            { label: "Total", value: stats.total, icon: Gavel, color: "text-blue-600 bg-blue-50" },
            { label: "Open for Bids", value: stats.open, icon: TrendingUp, color: "text-emerald-600 bg-emerald-50" },
            { label: "Evaluating", value: stats.evaluating, icon: Clock, color: "text-purple-600 bg-purple-50" },
          ].map((s) => (
            <div key={s.label} className="kpi-card flex items-center gap-3 animate-slide-up">
              <div className={`w-10 h-10 rounded-lg ${s.color} flex items-center justify-center`}>
                <s.icon size={18} />
              </div>
              <div>
                <div className="text-xl font-bold text-slate-900 tabular-nums">{s.value}</div>
                <div className="text-xs text-slate-500">{s.label}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 section-card p-4">
        <div className="relative flex-1">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            size={18}
          />
          <input
            type="text"
            placeholder="Search by title, reference, or description…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field pl-10"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field w-auto min-w-[160px]"
        >
          <option value="all">All Statuses</option>
          {TENDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {humanize(s)}
            </option>
          ))}
        </select>
      </div>

      {/* Error state */}
      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
          <AlertTriangle size={18} />
          <span>Failed to load tenders. Please try again.</span>
        </div>
      )}

      {/* Loading state */}
      {isLoading ? (
        <div className="space-y-3 stagger">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton h-28 animate-slide-up" />
          ))}
        </div>
      ) : tenders.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 24 }}
          className="empty-state"
        >
          <Gavel className="empty-state-icon" size={48} />
          <p className="empty-state-title">No tenders found</p>
          <p className="empty-state-desc">
            {searchTerm || statusFilter !== "all"
              ? "Adjust your filters or search terms to find what you're looking for."
              : "No tenders have been created yet."}
          </p>
        </motion.div>
      ) : (
        <motion.div
          initial="hidden"
          animate="show"
          variants={{
            hidden: { opacity: 0 },
            show: {
              opacity: 1,
              transition: { staggerChildren: 0.05 },
            },
          }}
          className="space-y-3"
        >
          {tenders.map((tender) => {
            const days = daysUntil(tender.submission_deadline);
            const deadlineUrgent = days !== null && days >= 0 && days <= 3;
            const deadlinePassed = days !== null && days < 0;

            return (
              <motion.a
                variants={{
                  hidden: { opacity: 0, y: 15 },
                  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } },
                }}
                whileHover={{ y: -2, scale: 1.005 }}
                whileTap={{ scale: 0.995 }}
                key={tender.id}
                href={`/dashboard/tenders/${tender.id}`}
                className="card-interactive block border-transparent shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="p-5">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span
                          className={`badge ${STATUS_BADGE_CLASSES[tender.status] || "bg-slate-100 text-slate-600"}`}
                        >
                          {humanize(tender.status)}
                        </span>
                        <span className="text-xs font-mono text-slate-400">
                          {tender.reference_number}
                        </span>
                        {deadlineUrgent && !deadlinePassed && (
                          <span className="badge bg-orange-100 text-orange-700 border-orange-200">
                            <Clock size={12} className="mr-1" />
                            {days}d left
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors truncate">
                        {tender.title}
                      </h3>
                      <p className="text-sm text-slate-500 line-clamp-1">
                        {tender.description || "No description provided."}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-6 lg:border-l lg:pl-6 lg:border-slate-100 shrink-0">
                      <div className="space-y-0.5">
                        <div className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                          Estimated Value
                        </div>
                        <div className="text-sm font-bold text-slate-900 tabular-nums">
                          {formatCurrency(tender.estimated_value)}
                        </div>
                      </div>
                      <div className="space-y-0.5">
                        <div className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                          Deadline
                        </div>
                        <div className={`text-sm font-semibold flex items-center gap-1.5 ${
                          deadlinePassed ? "text-red-500" : deadlineUrgent ? "text-orange-600" : "text-slate-700"
                        }`}>
                          <Clock size={14} className="text-slate-400" />
                          {formatDate(tender.submission_deadline)}
                        </div>
                      </div>
                      <div className="space-y-0.5">
                        <div className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                          Organization
                        </div>
                        <div className="text-sm text-slate-600 truncate max-w-[140px]">
                          {tender.org_name}
                        </div>
                      </div>
                      <div className="p-2 rounded-lg bg-slate-50 text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition-all">
                        <ChevronRight size={20} />
                      </div>
                    </div>
                  </div>
                </div>
              </motion.a>
            );
          })}
        </motion.div>
      )}
    </div>
  );
}

export default TendersPage;
