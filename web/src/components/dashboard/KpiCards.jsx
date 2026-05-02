"use client";
import { Gavel, TrendingUp, Inbox, FileSignature } from "lucide-react";
import { motion } from "motion/react";
import { formatCurrency } from "@/lib/utils";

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

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5, ease: "easeOut" }
    }
  };

  return (
    <motion.div
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {kpis.map((kpi) => (
        <motion.a
          key={kpi.label}
          href={kpi.href}
          variants={itemVariants}
          whileHover={{ y: -5, scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:border-blue-200 hover:shadow-lg transition-colors group relative overflow-hidden"
        >
          {/* Subtle gradient hover effect */}
          <div className="absolute inset-0 bg-gradient-to-br from-blue-50/0 to-blue-50/0 group-hover:from-blue-50/50 group-hover:to-transparent transition-all duration-300 pointer-events-none" />

          <div className="flex items-center justify-between mb-4 relative z-10">
            <motion.div
              className={`p-3 rounded-xl ${kpi.bg}`}
              whileHover={{ rotate: [0, -10, 10, 0] }}
              transition={{ duration: 0.5 }}
            >
              <kpi.icon size={22} className={kpi.color} />
            </motion.div>
          </div>
          <div className="text-3xl font-bold text-slate-900 group-hover:text-blue-600 transition-colors tabular-nums relative z-10">
            {kpi.value}
          </div>
          <div className="text-sm font-semibold text-slate-700 mt-2 relative z-10">{kpi.label}</div>
          <div className="text-xs text-slate-500 mt-1 relative z-10">{kpi.sub}</div>
        </motion.a>
      ))}
    </motion.div>
  );
}
