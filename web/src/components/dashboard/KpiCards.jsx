"use client";
import { Gavel, TrendingUp, Inbox, FileSignature } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { motion } from "motion/react";

/**
 * KpiCards — KPI summary grid for the dashboard.
 * @param {{ stats: any, isLoading: boolean, userRole: string }} props
 */
export default function KpiCards({ stats, isLoading, userRole }) {
  const isBidder = userRole === "bidder";

  const kpis = [
    {
      label: "Active Tenders",
      value: isLoading ? "—" : String(stats?.tenders?.active || 0),
      sub: `${stats?.tenders?.submission_open || 0} accepting bids`,
      icon: Gavel,
      color: "text-blue-600",
      bg: "bg-blue-50",
      href: "/dashboard/tenders",
    },
    {
      label: "Total Planned Value",
      value: isLoading
        ? "—"
        : formatCurrency(stats?.tenders?.total_value, true),
      sub: `${stats?.tenders?.total || 0} tenders`,
      icon: TrendingUp,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
      href: "/dashboard/reports",
    },
    {
      label: isBidder ? "My Submitted Offers" : "Under Evaluation",
      value: isLoading
        ? "—"
        : isBidder
          ? String(stats?.offers?.submitted || 0)
          : String(stats?.tenders?.under_evaluation || 0),
      sub: isBidder
        ? `${stats?.offers?.total || 0} total`
        : "Tenders awaiting scoring",
      icon: Inbox,
      color: "text-orange-600",
      bg: "bg-orange-50",
      href: isBidder ? "/dashboard/offers" : "/dashboard/evaluation",
    },
    {
      label: "Active Contracts",
      value: isLoading ? "—" : String(stats?.contracts?.total || 0),
      sub:
        formatCurrency(stats?.contracts?.total_value, true) + " active value",
      icon: FileSignature,
      color: "text-purple-600",
      bg: "bg-purple-50",
      href: "/dashboard/contracts",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {kpis.map((kpi) => (
        <motion.a
          key={kpi.label}
          href={kpi.href}
          whileHover={{ y: -4, scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          transition={{ type: "spring", stiffness: 400, damping: 25 }}
          className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:border-blue-300 hover:shadow-md transition-colors group block"
        >
          <div className="flex items-center justify-between mb-4">
            <div className={`p-2.5 rounded-xl ${kpi.bg} group-hover:scale-110 transition-transform duration-300`}>
              <kpi.icon size={20} className={kpi.color} />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 group-hover:text-blue-600 transition-colors tabular-nums">
            {kpi.value}
          </div>
          <div className="text-sm text-slate-600 mt-1">{kpi.label}</div>
          <div className="text-xs text-slate-400 mt-0.5">{kpi.sub}</div>
        </motion.a>
      ))}
    </div>
  );
}
