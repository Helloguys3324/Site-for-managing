"use client";
import { useQuery } from "@tanstack/react-query";
import useUser from "@/utils/useUser";
import { motion } from "motion/react";
import {
  FileText,
  Gavel,
  Inbox,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import KpiCards from "@/components/dashboard/KpiCards";
import ActivityFeed from "@/components/dashboard/ActivityFeed";
import DeadlineTimeline from "@/components/dashboard/DeadlineTimeline";
import BudgetChart from "@/components/dashboard/BudgetChart";
import { formatCurrency, humanize } from "@/lib/utils";

export default function DashboardHome() {
  const { data: user } = useUser();

  const { data: stats, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const res = await fetch("/api/dashboard");
      if (!res.ok) throw new Error("Failed to load dashboard");
      return res.json();
    },
  });

  const isBidder = user?.role === "bidder";
  const canManage = ["admin", "procurement_officer"].includes(user?.role);

  const quickLinks = [
    canManage && {
      label: "New Tender",
      href: "/dashboard/tenders/new",
      icon: Gavel,
      color: "bg-blue-600 hover:bg-blue-700",
    },
    canManage && {
      label: "New Plan",
      href: "/dashboard/plans/new",
      icon: FileText,
      color: "bg-emerald-600 hover:bg-emerald-700",
    },
    isBidder && {
      label: "Browse Tenders",
      href: "/dashboard/search",
      icon: Gavel,
      color: "bg-blue-600 hover:bg-blue-700",
    },
    isBidder && {
      label: "My Offers",
      href: "/dashboard/offers",
      icon: Inbox,
      color: "bg-orange-600 hover:bg-orange-700",
    },
  ].filter(Boolean);

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.05
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: {
      opacity: 1,
      y: 0,
      transition: {
        type: "spring",
        bounce: 0.2,
        duration: 0.8
      }
    }
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-8 pb-12"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Dashboard</h1>
          <p className="text-slate-500 mt-1 flex items-center gap-2">
            Welcome back, <span className="font-semibold text-slate-700">{user?.name || user?.email}</span>
            <span className="text-slate-300">•</span>
            <span className="badge bg-blue-50 text-blue-700 border-blue-100">
              {humanize(user?.role)}
            </span>
          </p>
        </div>
        {quickLinks.length > 0 && (
          <div className="flex gap-3 flex-wrap">
            {quickLinks.slice(0, 2).map((link) => (
              <motion.a
                whileHover={{ scale: 1.05, y: -2 }}
                whileTap={{ scale: 0.95 }}
                key={link.href}
                href={link.href}
                className={`flex items-center gap-2 px-4 py-2 ${link.color} text-white rounded-xl text-sm font-semibold shadow-sm transition-shadow hover:shadow-lg`}
              >
                <link.icon size={18} /> {link.label}
              </motion.a>
            ))}
          </div>
        )}
      </motion.div>

      {/* KPI Cards */}
      <motion.div variants={itemVariants}>
        <KpiCards stats={stats} isLoading={isLoading} userRole={user?.role} />
      </motion.div>

      {/* Main grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Activity Feed — 2 cols */}
        <motion.div variants={itemVariants} className="xl:col-span-2 section-card flex flex-col bg-white/60 backdrop-blur-sm border-white/40 shadow-xl shadow-slate-200/50">
          <div className="section-header">
            <h3 className="section-title flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-500" />
              Recent Activity
            </h3>
            {["admin", "auditor"].includes(user?.role) && (
              <a
                href="/dashboard/audit"
                className="text-xs font-semibold text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg hover:bg-blue-100 transition-colors"
              >
                Full audit log →
              </a>
            )}
          </div>
          <div className="p-5 flex-1 overflow-y-auto">
            <ActivityFeed maxItems={8} />
          </div>
        </motion.div>

        {/* System overview */}
        <motion.div variants={itemVariants} className="section-card p-6 flex flex-col justify-between bg-white/60 backdrop-blur-sm border-white/40 shadow-xl shadow-slate-200/50">
          <div className="space-y-6">
            <h3 className="section-title">System Overview</h3>
            
            <div className="space-y-4">
              {[
                {
                  label: "Under Evaluation",
                  key: "under_evaluation",
                  color: "bg-purple-500",
                  max: stats?.tenders?.total,
                },
                {
                  label: "Open for Bids",
                  key: "submission_open",
                  color: "bg-emerald-500",
                  max: stats?.tenders?.total,
                },
                {
                  label: "Awarded",
                  key: "awarded",
                  color: "bg-teal-500",
                  max: stats?.tenders?.total,
                },
              ].map((row) => {
                const val = stats?.tenders?.[row.key] || 0;
                const pct = row.max ? Math.min((val / row.max) * 100, 100) : 0;
                return (
                  <div key={row.key}>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-slate-600 font-medium">{row.label}</span>
                      <span className="font-bold text-slate-900 tabular-nums">
                        {isLoading ? "—" : val}
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                      <div
                        className={`${row.color} h-full rounded-full transition-all duration-1000 ease-out`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-6 border-t border-slate-100">
              <div className="flex items-center gap-2 text-sm text-emerald-600 font-bold mb-4 bg-emerald-50 w-fit px-3 py-1.5 rounded-lg border border-emerald-100">
                <CheckCircle2 size={16} /> All Systems Operational
              </div>
              <div className="space-y-3">
                {[
                  { label: "Total Tenders", val: stats?.tenders?.total || 0 },
                  {
                    label: "Active Contracts",
                    val: stats?.contracts?.total || 0,
                  },
                  {
                    label: "Contract Value",
                    val: formatCurrency(stats?.contracts?.total_value, true),
                  },
                ].map((r) => (
                  <div key={r.label} className="flex justify-between text-sm items-center p-2 rounded-lg hover:bg-slate-50 transition-colors">
                    <span className="text-slate-500 font-medium">{r.label}</span>
                    <span className="font-bold text-slate-800 tabular-nums">
                      {isLoading ? "—" : r.val}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-start gap-3 mt-8">
            <div className="p-1.5 bg-white rounded-lg border border-slate-200 shadow-sm shrink-0">
              <AlertCircle
                size={16}
                className="text-blue-600"
              />
            </div>
            <p className="text-xs font-medium text-slate-600 leading-relaxed pt-0.5">
              EU Public Procurement Directives compliant. All actions are
              audit-logged and immutable.
            </p>
          </div>
        </motion.div>
      </div>

      {/* Bottom row — deadline timeline + budget chart */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <DeadlineTimeline />
        {["admin", "procurement_officer", "auditor"].includes(user?.role) && (
          <BudgetChart />
        )}
      </motion.div>
    </motion.div>
  );
}
