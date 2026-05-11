"use client";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { formatCurrency } from "@/lib/utils";

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-md p-3 text-xs">
      <div className="font-semibold text-slate-800 mb-2">{label}</div>
      {payload.map((p) => (
        <div key={p.dataKey} className="flex items-center gap-2">
          <div
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: p.fill }}
          />
          <span className="text-slate-600">{p.name}:</span>
          <span className="font-semibold">{formatCurrency(p.value, true)}</span>
        </div>
      ))}
    </div>
  );
};

/**
 * BudgetChart — planned vs awarded contract value by procurement plan.
 */
export default function BudgetChart() {
  const { data, isLoading } = useQuery({
    queryKey: ["reports", "budget"],
    queryFn: async () => {
      const res = await fetch("/api/reports?type=budget");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const chartData = (data?.budgetData || []).slice(0, 8).map((d) => ({
    name:
      d.plan_title?.length > 16
        ? d.plan_title.slice(0, 16) + "…"
        : d.plan_title,
    Planned: parseFloat(d.planned_value || 0),
    Awarded: parseFloat(d.awarded_value || 0),
  }));

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
      <div className="p-5 border-b border-slate-100 flex items-center justify-between">
        <h3 className="font-semibold text-slate-900">Budget Utilization</h3>
        <a
          href="/dashboard/reports?type=budget"
          className="text-xs text-blue-600 hover:underline font-medium"
        >
          Full report →
        </a>
      </div>
      <div className="p-5">
        {isLoading ? (
          <div className="h-48 bg-slate-100 rounded-xl" />
        ) : chartData.length === 0 ? (
          <div className="h-48 flex items-center justify-center text-slate-400 text-sm">
            No budget data yet
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <BarChart
              data={chartData}
              margin={{ top: 4, right: 4, bottom: 4, left: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis
                tick={{ fontSize: 10 }}
                tickFormatter={(v) => formatCurrency(v, true)}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="Planned" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Awarded" fill="#3B82F6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
        <div className="flex items-center gap-6 mt-3 justify-center">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <div className="w-3 h-3 rounded-sm bg-slate-300" /> Planned
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <div className="w-3 h-3 rounded-sm bg-blue-500" /> Awarded
          </div>
        </div>
      </div>
    </div>
  );
}
