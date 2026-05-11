"use client";

import { useMemo, useState } from "react";
import { useInfiniteTenders } from "@/hooks/useTenders";
import { formatCurrency, formatDate, humanize } from "@/lib/utils";
import { STATUS_BADGE_CLASSES } from "@/lib/constants";
import {
  Activity,
  Globe2,
  LoaderCircle,
  WifiOff,
  ChevronRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

const CHART_COLORS = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ef4444",
  "#14b8a6",
  "#6366f1",
  "#f97316",
];

function toNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export default function MTenderExplorerPage() {
  const [status, setStatus] = useState("all");
  const [method, setMethod] = useState("all");
  const [cpv, setCpv] = useState("");
  const [minValue, setMinValue] = useState("");
  const [maxValue, setMaxValue] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const filters = useMemo(
    () => ({
      limit: 100,
      status: status !== "all" ? status : undefined,
      procurement_method: method !== "all" ? method : undefined,
      cpv_code: cpv || undefined,
      min_value: minValue || undefined,
      max_value: maxValue || undefined,
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
    }),
    [status, method, cpv, minValue, maxValue, dateFrom, dateTo],
  );

  const {
    data,
    isLoading,
    isFetching,
    isError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteTenders(filters, { refetchInterval: 30_000 });

  const tenders = useMemo(() => {
    const byId = new Map();
    for (const page of data?.pages || []) {
      for (const item of page.items || []) {
        if (!byId.has(item.id)) byId.set(item.id, item);
      }
    }
    return Array.from(byId.values());
  }, [data]);

  const source = data?.pages?.[0]?.source;
  const currency = tenders[0]?.currency || "MDL";

  const statusData = useMemo(() => {
    const grouped = new Map();
    for (const tender of tenders) {
      const key = tender.status_label || humanize(tender.status || "unknown");
      grouped.set(key, (grouped.get(key) || 0) + 1);
    }
    return Array.from(grouped.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [tenders]);

  const categoryValueData = useMemo(() => {
    const grouped = new Map();
    for (const tender of tenders) {
      const key = tender.category_label || humanize(tender.main_category || "other");
      grouped.set(key, (grouped.get(key) || 0) + toNumber(tender.estimated_value));
    }
    return Array.from(grouped.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
  }, [tenders]);

  const methodData = useMemo(() => {
    const grouped = new Map();
    for (const tender of tenders) {
      const key =
        tender.procurement_method_label ||
        humanize(tender.procurement_method || "unknown");
      grouped.set(key, (grouped.get(key) || 0) + 1);
    }
    return Array.from(grouped.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
  }, [tenders]);

  const cpvData = useMemo(() => {
    const grouped = new Map();
    for (const tender of tenders) {
      const key = tender.cpv_code || "N/A";
      const current = grouped.get(key) || {
        code: key,
        description: tender.cpv_description || "Unclassified",
        count: 0,
        value: 0,
      };
      current.count += 1;
      current.value += toNumber(tender.estimated_value);
      grouped.set(key, current);
    }
    return Array.from(grouped.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }, [tenders]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="page-heading">MTender Explorer</h1>
          <p className="page-subheading">
            Live OCDS feed from public.mtender.gov.md with status, value, and CPV analytics.
          </p>
        </div>
        <div
          className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium border ${
            isError
              ? "bg-red-50 text-red-700 border-red-200"
              : source === "mtender"
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-amber-50 text-amber-700 border-amber-200"
          }`}
        >
          {isError ? (
            <WifiOff size={16} />
          ) : isFetching ? (
            <LoaderCircle size={16} className="animate-spin" />
          ) : (
            <Globe2 size={16} />
          )}
          {isError
            ? "Connection issue"
            : source === "mtender"
              ? "Live MTender"
              : "Local/Demo source"}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        <select
          className="input-field"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="all">All statuses</option>
          <option value="submission_open">Submission Open</option>
          <option value="under_evaluation">Under Evaluation</option>
          <option value="awarded">Awarded</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select
          className="input-field"
          value={method}
          onChange={(e) => setMethod(e.target.value)}
        >
          <option value="all">All methods</option>
          <option value="open">Open</option>
          <option value="selective">Selective</option>
          <option value="limited">Limited</option>
          <option value="direct">Direct</option>
        </select>
        <input
          className="input-field"
          placeholder="CPV prefix (e.g. 450)"
          value={cpv}
          onChange={(e) => setCpv(e.target.value)}
        />
        <div className="grid grid-cols-2 gap-3">
          <input
            className="input-field"
            type="number"
            min="0"
            placeholder="Min value"
            value={minValue}
            onChange={(e) => setMinValue(e.target.value)}
          />
          <input
            className="input-field"
            type="number"
            min="0"
            placeholder="Max value"
            value={maxValue}
            onChange={(e) => setMaxValue(e.target.value)}
          />
        </div>
        <input
          className="input-field"
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
        />
        <input
          className="input-field"
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="section-card p-5">
          <h3 className="section-title mb-4">Status Distribution</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={92}
                  paddingAngle={2}
                >
                  {statusData.map((entry, index) => (
                    <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="section-card p-5 xl:col-span-2">
          <h3 className="section-title mb-4">Value by Procurement Category</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryValueData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" hide />
                <YAxis tickFormatter={(v) => formatCurrency(v, true, currency)} />
                <Tooltip
                  formatter={(v) => formatCurrency(v, false, currency)}
                  labelFormatter={(label) => String(label)}
                />
                <Bar dataKey="value" fill="#3b82f6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="section-card p-5">
          <h3 className="section-title mb-3">Procurement Method Breakdown</h3>
          <div className="space-y-2">
            {methodData.map((row, idx) => (
              <div key={row.name} className="flex items-center justify-between text-sm">
                <span className="text-slate-700 truncate pr-3">{row.name}</span>
                <span
                  className="text-xs font-semibold px-2 py-1 rounded"
                  style={{
                    backgroundColor: `${CHART_COLORS[idx % CHART_COLORS.length]}22`,
                    color: CHART_COLORS[idx % CHART_COLORS.length],
                  }}
                >
                  {row.value}
                </span>
              </div>
            ))}
            {!methodData.length && (
              <div className="text-sm text-slate-400">No data for current filters.</div>
            )}
          </div>
        </div>

        <div className="section-card p-5">
          <h3 className="section-title mb-3">Top CPV Classifications</h3>
          <div className="space-y-2 max-h-72 overflow-auto pr-1">
            {cpvData.map((row) => (
              <div key={row.code} className="p-2.5 rounded-lg border border-slate-200 bg-white">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-slate-500">{row.code}</span>
                  <span className="text-xs text-slate-400">{row.count} tenders</span>
                </div>
                <div className="text-sm text-slate-700 truncate">{row.description}</div>
                <div className="text-xs text-slate-500 mt-1">
                  {formatCurrency(row.value, false, currency)}
                </div>
              </div>
            ))}
            {!cpvData.length && (
              <div className="text-sm text-slate-400">No CPV data for current filters.</div>
            )}
          </div>
        </div>
      </div>

      <div className="section-card overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="section-title">Live Tender Feed</h3>
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <Activity size={14} />
            {tenders.length} loaded
          </div>
        </div>
        {isLoading ? (
          <div className="p-6 text-sm text-slate-500">Loading tenders…</div>
        ) : !tenders.length ? (
          <div className="p-6 text-sm text-slate-500">No tenders found for current filters.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {tenders.slice(0, 50).map((tender) => (
              <a
                key={tender.id}
                href={`/dashboard/tenders/${encodeURIComponent(tender.id)}`}
                className="p-4 flex items-start justify-between gap-3 hover:bg-slate-50 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                    <span
                      className={`badge ${
                        STATUS_BADGE_CLASSES[tender.status] ||
                        "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {tender.status_label || humanize(tender.status)}
                    </span>
                    <span className="font-mono text-xs text-slate-400 truncate">
                      {tender.reference_number}
                    </span>
                  </div>
                  <div className="font-semibold text-slate-900 truncate">{tender.title}</div>
                  <div className="text-sm text-slate-500 truncate">{tender.org_name}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-semibold text-slate-800">
                    {formatCurrency(tender.estimated_value, false, tender.currency)}
                  </div>
                  <div className="text-xs text-slate-500">{formatDate(tender.submission_deadline)}</div>
                  <ChevronRight size={15} className="ml-auto mt-1 text-slate-300" />
                </div>
              </a>
            ))}
          </div>
        )}
        {hasNextPage && (
          <div className="p-4 border-t border-slate-100">
            <button
              onClick={() => fetchNextPage()}
              disabled={isFetchingNextPage}
              className="btn-secondary w-full"
            >
              {isFetchingNextPage ? "Loading more…" : "Load more"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
