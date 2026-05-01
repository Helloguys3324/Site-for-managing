"use client";
import { Gavel, TrendingUp, Inbox, FileSignature } from "lucide-react";
import { motion } from "motion/react";
import { formatCurrency } from "@/lib/utils";

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const cardVariants = {
  hidden: { opacity: 0, scale: 0.95, y: 10 },
  show: { opacity: 1, scale: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } },
};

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
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
    >
      {kpis.map((kpi) => (
        <motion.a
          key={kpi.label}
          href={kpi.href}
          variants={cardVariants}
          whileHover={{ y: -5, boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)", borderColor: "#93c5fd" }}
          whileTap={{ scale: 0.98 }}
          className="block bg-white p-6 rounded-xl border border-slate-200 shadow-sm transition-colors group"
        >
          <div className="flex items-center justify-between mb-4">
            <div className={`p-2.5 rounded-xl ${kpi.bg}`}>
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
    </motion.div>
  );
}
