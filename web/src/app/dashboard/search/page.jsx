"use client";
import { useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "motion/react";
import useUser from "@/utils/useUser";
import { formatCurrency, formatDate, humanize } from "@/lib/utils";
import { Search, Gavel, FileText, FileSignature, ChevronRight } from "lucide-react";

const TYPE_ICON = { tender: Gavel, plan: FileText, contract: FileSignature };
const TYPE_COLORS = {
  tender: "text-blue-600 bg-blue-50 border-blue-100",
  plan: "text-emerald-600 bg-emerald-50 border-emerald-100",
  contract: "text-purple-600 bg-purple-50 border-purple-100",
};

const STATUS_STYLES = {
  draft: "bg-slate-100 text-slate-600",
  published: "bg-blue-100 text-blue-700",
  submission_open: "bg-emerald-100 text-emerald-700",
  active: "bg-emerald-100 text-emerald-700",
  awarded: "bg-teal-100 text-teal-700",
  approved: "bg-blue-100 text-blue-700",
  cancelled: "bg-red-100 text-red-600",
};

const TYPE_LINKS = {
  tender: (id) => `/dashboard/tenders/${id}`,
  plan: (id) => `/dashboard/plans/${id}`,
  contract: (id) => `/dashboard/contracts/${id}`,
};

export default function SearchPage() {
  const { data: user } = useUser();
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const handleSearch = useCallback((value) => {
    setQuery(value);
    const timer = setTimeout(() => setDebouncedQuery(value), 300);
    return () => clearTimeout(timer);
  }, []);

  const { data, isLoading } = useQuery({
    queryKey: ["search", debouncedQuery, typeFilter],
    queryFn: async () => {
      if (!debouncedQuery.trim()) return { results: [] };
      const p = new URLSearchParams({ q: debouncedQuery, type: typeFilter });
      const res = await fetch(`/api/search?${p}`);
      if (!res.ok) throw new Error("Search failed");
      return res.json();
    },
    enabled: debouncedQuery.length > 0,
  });

  const results = data?.results || [];
  const isBidder = user?.role === "bidder";

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="text-center mt-4 mb-8">
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
          {isBidder ? "Tender Marketplace" : "Global Search"}
        </h1>
        <p className="text-slate-500 mt-2">
          {isBidder
            ? "Discover open tenders and submit your offers"
            : "Search across tenders, plans, and contracts"}
        </p>
      </div>

      <div className="relative z-10">
        <Search
          size={24}
          className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          className="w-full pl-14 pr-4 py-5 bg-white border border-slate-200 rounded-2xl text-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-sm transition-all"
          placeholder="Search by title, reference number, or description..."
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          autoFocus
        />
      </div>

      <div className="flex gap-2 flex-wrap justify-center animate-fade-in">
        {[
          ["all", "All Results"],
          ["tenders", "Tenders"],
          ...(isBidder
            ? []
            : [
                ["plans", "Plans"],
                ["contracts", "Contracts"],
              ]),
        ].map(([val, label]) => (
          <button
            key={val}
            onClick={() => setTypeFilter(val)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200 ${typeFilter === val ? "bg-slate-800 text-white shadow-sm" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {query && isLoading && (
        <div className="space-y-3 stagger mt-8">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-24 animate-slide-up" />
          ))}
        </div>
      )}

      {query && !isLoading && results.length === 0 && (
        <div className="empty-state animate-scale-in mt-8">
          <Search className="empty-state-icon" size={48} />
          <h3 className="empty-state-title">
            No results found for "{query}"
          </h3>
          <p className="empty-state-desc">
            Try different keywords or broader search terms.
          </p>
        </div>
      )}

      {results.length > 0 && (
        <div className="space-y-4 mt-8">
          <div className="text-sm font-medium text-slate-500 flex items-center gap-2">
            <span className="bg-slate-200 text-slate-700 px-2 py-0.5 rounded-md">{data?.total}</span> 
            results for <span className="text-slate-900 font-semibold">"{query}"</span>
          </div>
          
          <motion.div
            className="space-y-3"
            initial="hidden"
            animate="show"
            variants={{
              hidden: { opacity: 0 },
              show: {
                opacity: 1,
                transition: { staggerChildren: 0.05 }
              }
            }}
          >
            <AnimatePresence mode="popLayout">
              {results.map((result, idx) => {
                const Icon = TYPE_ICON[result.type] || FileText;
                const colorClass = TYPE_COLORS[result.type] || "text-slate-600 bg-slate-50 border-slate-200";
                const link = TYPE_LINKS[result.type]?.(result.id) || "#";

                return (
                  <motion.a
                    key={`${result.type}-${result.id}`}
                    href={link}
                    layout
                    initial={{ opacity: 0, scale: 0.95, y: 15 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
                    whileHover={{ scale: 1.01, boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)" }}
                    whileTap={{ scale: 0.99 }}
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    className="card-interactive block"
                  >
                    <div className="p-4 sm:p-5">
                      <div className="flex items-start gap-4">
                      <div className={`p-3 rounded-xl border shrink-0 ${colorClass}`}>
                        <Icon size={20} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1.5">
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                            {result.type}
                          </span>
                          {result.status && (
                            <span
                              className={`badge ${STATUS_STYLES[result.status] || "bg-slate-100 text-slate-600"}`}
                            >
                              {humanize(result.status)}
                            </span>
                          )}
                          {result.reference_number && (
                            <span className="text-xs font-mono text-slate-400 border border-slate-200 px-1.5 py-0.5 rounded-md">
                              {result.reference_number}
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors truncate">
                          {result.title}
                        </h3>
                        <div className="flex items-center gap-4 mt-2 text-xs text-slate-500 flex-wrap">
                          {result.org_name && <span className="font-medium text-slate-700">{result.org_name}</span>}
                          {result.estimated_value && (
                            <span className="flex items-center gap-1">
                              <span className="text-[10px] uppercase tracking-wider text-slate-400">Value:</span> 
                              <span className="tabular-nums font-semibold text-slate-700">{formatCurrency(result.estimated_value)}</span>
                            </span>
                          )}
                          {result.submission_deadline && (
                            <span className="flex items-center gap-1">
                              <span className="text-[10px] uppercase tracking-wider text-slate-400">Deadline:</span> 
                              <span className="text-slate-700">{formatDate(result.submission_deadline)}</span>
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="p-2 rounded-lg bg-slate-50 text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-600 transition-all shrink-0 mt-2">
                        <ChevronRight size={18} />
                      </div>
                    </div>
                  </div>
                </motion.a>
              );
            })}
            </AnimatePresence>
          </motion.div>
        </div>
      )}

      {!query && (
        <div className="empty-state mt-12 animate-fade-in">
          <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6">
            <Search size={32} className="text-slate-300" />
          </div>
          <p className="text-lg font-medium text-slate-700">
            Start typing to explore
          </p>
          <p className="text-sm text-slate-500 mt-2 max-w-sm mx-auto">
            {isBidder 
              ? "Find relevant procurement opportunities by searching keywords or CPV codes."
              : "Quickly locate tenders, plans, organizations, or specific contracts."}
          </p>
        </div>
      )}
    </div>
  );
}
