"use client";
import { useQuery } from "@tanstack/react-query";
import {
  ShieldCheck,
  Gavel,
  FileText,
  FileSignature,
  Clock,
  Users,
} from "lucide-react";
import { formatRelativeTime } from "@/lib/utils";

const ACTION_MAP = {
  TENDER_CREATE: {
    label: "Tender created",
    icon: Gavel,
    color: "bg-blue-50 text-blue-600",
  },
  TENDER_STATUS_CHANGE: {
    label: "Tender updated",
    icon: Gavel,
    color: "bg-blue-50 text-blue-600",
  },
  PLAN_CREATE: {
    label: "Plan created",
    icon: FileText,
    color: "bg-emerald-50 text-emerald-600",
  },
  PLAN_STATUS_CHANGE: {
    label: "Plan updated",
    icon: FileText,
    color: "bg-emerald-50 text-emerald-600",
  },
  PLAN_ITEM_ADD: {
    label: "Plan item added",
    icon: FileText,
    color: "bg-emerald-50 text-emerald-600",
  },
  OFFER_CREATE: {
    label: "Offer created",
    icon: Clock,
    color: "bg-orange-50 text-orange-600",
  },
  OFFER_STATUS_CHANGE: {
    label: "Offer updated",
    icon: Clock,
    color: "bg-orange-50 text-orange-600",
  },
  CONTRACT_CREATE: {
    label: "Contract created",
    icon: FileSignature,
    color: "bg-teal-50 text-teal-600",
  },
  CONTRACT_STATUS_CHANGE: {
    label: "Contract updated",
    icon: FileSignature,
    color: "bg-teal-50 text-teal-600",
  },
  EVALUATION_SCORE: {
    label: "Score submitted",
    icon: ShieldCheck,
    color: "bg-purple-50 text-purple-600",
  },
  ONBOARDING_COMPLETE: {
    label: "User onboarded",
    icon: Users,
    color: "bg-slate-50 text-slate-600",
  },
};

/**
 * ActivityFeed — recent audit log entries for the dashboard.
 */
export default function ActivityFeed({ maxItems = 8 }) {
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard-activity"],
    queryFn: async () => {
      const res = await fetch("/api/dashboard");
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
    staleTime: 30_000,
  });

  const activity = (data?.recentActivity || []).slice(0, maxItems);

  return (
    <div className="space-y-3 dashboard-log-list">
      {isLoading ? (
        Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 p-4 rounded-xl border border-slate-200 bg-white/70">
            <div className="w-10 h-10 rounded-xl bg-slate-100 shrink-0" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3.5 bg-slate-100 rounded w-44" />
              <div className="h-3 bg-slate-100 rounded w-32" />
            </div>
          </div>
        ))
      ) : activity.length === 0 ? (
        <div className="py-10 text-center text-slate-400 text-sm">
          No recent activity
        </div>
      ) : (
        activity.map((entry, idx) => {
          const config = ACTION_MAP[entry.action] || {
            label: entry.action,
            icon: ShieldCheck,
            color: "bg-slate-50 text-slate-500",
          };
          const Icon = config.icon;
          return (
            <div
              key={idx}
              className="dashboard-log-item dashboard-log-item--compact flex items-start gap-3 p-4 rounded-xl"
            >
              <div className={`p-2.5 rounded-lg shrink-0 ${config.color}`}>
                <Icon size={16} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[15px] font-semibold text-slate-800">
                  {config.label}
                </div>
                <div className="text-sm text-slate-500 mt-0.5">
                  {entry.user_email || "System"}
                  {" · "}
                  {entry.entity_type}
                </div>
              </div>
              <span className="text-sm text-slate-400 shrink-0 mt-0.5">
                {formatRelativeTime(entry.timestamp)}
              </span>
            </div>
          );
        })
      )}
    </div>
  );
}
