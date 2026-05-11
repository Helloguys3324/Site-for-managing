"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { formatCurrency } from "@/lib/utils";
import { BarChart3, TrendingUp, FileText, Users, Download, AlertTriangle } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

const COLORS = [
  "#3b82f6", // blue-500
  "#10b981", // emerald-500
  "#f59e0b", // amber-500
  "#ef4444", // red-500
  "#8b5cf6", // violet-500
  "#ec4899", // pink-500
  "#06b6d4", // cyan-500
];

export default function ReportsPage() {
  const [activeReport, setActiveReport] = useState("overview");

  const { data, isLoading, error } = useQuery({
    queryKey: ["reports", activeReport],
    queryFn: async () => {
      const res = await fetch(`/api/reports?type=${activeReport}`);
      if (!res.ok) throw new Error("Failed to fetch report");
      return res.json();
    },
  });

  const reportTabs = [
    { id: "overview", label: "Overview", icon: BarChart3 },
    { id: "budget", label: "Budget", icon: TrendingUp },
    { id: "timeline", label: "Timeline", icon: FileText },
    { id: "audit_summary", label: "User Activity", icon: Users },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-heading">
            Reports & Analytics
          </h1>
          <p className="page-subheading">
            Procurement insights and performance metrics
          </p>
        </div>
        <button className="btn-secondary">
          <Download size={16} /> Export CSV
        </button>
      </div>

      <div className="flex gap-1 bg-white border border-slate-200 p-1 rounded-xl w-fit flex-wrap shadow-sm animate-fade-in">
        {reportTabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveReport(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
              activeReport === tab.id 
                ? "bg-slate-100 text-slate-900 shadow-sm" 
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
            }`}
          >
            <tab.icon size={16} className={activeReport === tab.id ? "text-blue-600" : ""} /> {tab.label}
          </button>
        ))}
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 stagger">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton h-64 animate-slide-up" />
          ))}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
          <AlertTriangle size={18} />
          <span>Failed to load report data. Please try again.</span>
        </div>
      )}

      {/* Overview Report */}
      {!isLoading && activeReport === "overview" && data && (
        <div className="space-y-6 stagger">
          <div className="section-card p-6 animate-slide-up">
            <h2 className="section-title mb-6">
              Tenders by Status
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.tenderStats}
                      dataKey="count"
                      nameKey="status"
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={2}
                    >
                      {data.tenderStats.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip 
                      formatter={(value, name) => [value, name.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())]}
                      contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-3">
                {data.tenderStats.map((s, i) => (
                  <div
                    key={s.status}
                    className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-100"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-3 h-3 rounded-full shadow-sm"
                        style={{ backgroundColor: COLORS[i % COLORS.length] }}
                      />
                      <span className="text-sm font-medium text-slate-700 capitalize">
                        {s.status.replace(/_/g, " ")}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-slate-900 tabular-nums">
                        {s.count}
                      </span>
                      <span className="text-xs text-slate-500 font-medium ml-3 tabular-nums">
                        {formatCurrency(s.total_value)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="section-card p-6 animate-slide-up">
              <h2 className="section-title mb-6">Offers by Status</h2>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.offerStats}
                    margin={{ top: 0, right: 0, bottom: 0, left: -20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis 
                      dataKey="status" 
                      tick={{ fontSize: 11, fill: '#64748b' }} 
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => v.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())}
                    />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <RechartsTooltip 
                      cursor={{fill: '#f8fafc'}}
                      contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    />
                    <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            
            <div className="section-card p-6 animate-slide-up">
              <h2 className="section-title mb-6">Contracts by Status</h2>
              <div className="space-y-3">
                {data.contractStats.map((s, i) => (
                  <div key={s.status} className="flex items-center gap-4 p-3 bg-slate-50 rounded-lg border border-slate-100">
                    <div
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: COLORS[i % COLORS.length] }}
                    />
                    <span className="text-sm font-medium text-slate-700 capitalize flex-1">
                      {s.status.replace(/_/g, " ")}
                    </span>
                    <div className="text-right">
                      <span className="font-bold text-slate-900 tabular-nums">
                        {s.count}
                      </span>
                      <span className="text-xs text-slate-500 font-medium ml-3 w-16 inline-block tabular-nums text-right">
                        {formatCurrency(s.total_value)}
                      </span>
                    </div>
                  </div>
                ))}
                {data.contractStats.length === 0 && (
                  <div className="text-center py-8 text-slate-400 text-sm">No contracts found</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Budget Report */}
      {!isLoading && activeReport === "budget" && data && (
        <div className="section-card p-6 animate-slide-up">
          <h2 className="section-title mb-6">
            Budget Utilization by Plan
          </h2>
          {data.budgetData?.length === 0 ? (
            <div className="empty-state">
              <p className="empty-state-title">No budget data available</p>
            </div>
          ) : (
            <div className="space-y-5 stagger">
              {data.budgetData?.map((plan) => {
                const utilization =
                  plan.planned_value > 0
                    ? (parseFloat(plan.awarded_value) / parseFloat(plan.planned_value)) * 100
                    : 0;
                return (
                  <div
                    key={plan.plan_title}
                    className="border border-slate-200 rounded-xl p-5 hover:border-blue-200 transition-colors animate-slide-up"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <div className="font-bold text-slate-900 text-base">
                          {plan.plan_title}
                        </div>
                        <div className="text-xs font-medium text-slate-500 mt-0.5">
                          Year {plan.year} · <span className="text-slate-400">{plan.contracts_count} contracts</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-slate-900 tabular-nums text-lg">
                          {utilization.toFixed(1)}% <span className="text-xs text-slate-500 font-normal ml-1 uppercase tracking-wider">Utilized</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-1000 ${utilization > 90 ? "bg-red-500" : utilization > 70 ? "bg-amber-500" : "bg-emerald-500"}`}
                          style={{ width: `${Math.min(utilization, 100)}%` }}
                        />
                      </div>
                    </div>
                    <div className="flex justify-between text-xs font-medium text-slate-500">
                      <span>Awarded: <span className="text-slate-900 tabular-nums">{formatCurrency(plan.awarded_value)}</span></span>
                      <span>Budget: <span className="text-slate-900 tabular-nums">{formatCurrency(plan.planned_value)}</span></span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Timeline Report */}
      {!isLoading && activeReport === "timeline" && data && (
        <div className="section-card p-6 animate-slide-up">
          <h2 className="section-title mb-6">
            Monthly Tender Activity
          </h2>
          {data.timelineData?.length === 0 ? (
            <div className="empty-state">
              <p className="empty-state-title">No timeline data available for this year</p>
            </div>
          ) : (
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.timelineData?.map((t) => ({
                    ...t,
                    month: new Date(t.month).toLocaleDateString("en-GB", { month: "short" }),
                  }))}
                  margin={{ top: 10, right: 10, bottom: 0, left: -20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <RechartsTooltip 
                    cursor={{fill: '#f8fafc'}}
                    contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                  <Bar dataKey="tenders_created" name="Created" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={50} />
                  <Bar dataKey="tenders_awarded" name="Awarded" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={50} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {/* Audit Summary */}
      {!isLoading && activeReport === "audit_summary" && data && (
        <div className="section-card animate-slide-up">
          <div className="section-header">
            <h2 className="section-title">
              User Activity Summary
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="data-table w-full">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th className="text-right">Total Actions</th>
                  <th className="text-right">Last Active</th>
                </tr>
              </thead>
              <tbody>
                {data.auditSummary?.map((u) => (
                  <tr key={u.email} className="group">
                    <td className="font-medium text-slate-900 group-hover:text-blue-600 transition-colors">
                      {u.email}
                    </td>
                    <td>
                      <span className="badge bg-slate-100 text-slate-600 capitalize">
                        {u.role?.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="text-right font-bold text-slate-900 tabular-nums">
                      {u.actions_count.toLocaleString()}
                    </td>
                    <td className="text-right text-slate-500 text-xs tabular-nums">
                      {u.last_action ? new Date(u.last_action).toLocaleString("en-GB", { 
                        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' 
                      }) : "Never"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.auditSummary?.length === 0 && (
              <div className="empty-state">
                <p className="empty-state-title">No user activity recorded yet</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
