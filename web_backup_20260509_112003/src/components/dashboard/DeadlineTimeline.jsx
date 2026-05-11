"use client";
import { useQuery } from "@tanstack/react-query";
import { Clock, AlertTriangle, CheckCircle2 } from "lucide-react";
import { formatDate, daysUntil } from "@/lib/utils";

function DeadlineItem({ tender }) {
  const days = daysUntil(tender.submission_deadline);
  const isPast = days !== null && days < 0;
  const isUrgent = days !== null && days >= 0 && days <= 3;
  const isSoon = days !== null && days > 3 && days <= 7;

  const color = isPast
    ? "border-slate-200 bg-slate-50"
    : isUrgent
      ? "border-red-200 bg-red-50"
      : isSoon
        ? "border-orange-200 bg-orange-50"
        : "border-slate-200 bg-white";

  const iconColor = isPast
    ? "text-slate-400"
    : isUrgent
      ? "text-red-500"
      : isSoon
        ? "text-orange-500"
        : "text-blue-500";

  const label = isPast
    ? "Closed"
    : days === 0
      ? "Today!"
      : days === 1
        ? "Tomorrow"
        : `${days}d left`;

  return (
    <a
      href={`/dashboard/tenders/${tender.id}`}
      className={`flex items-center gap-4 p-4 rounded-xl border ${color} hover:shadow-sm transition-all group`}
    >
      <div className={`shrink-0 ${iconColor}`}>
        {isPast ? (
          <CheckCircle2 size={18} />
        ) : isUrgent ? (
          <AlertTriangle size={18} />
        ) : (
          <Clock size={18} />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold text-slate-900 truncate group-hover:text-blue-600 transition-colors">
          {tender.title}
        </div>
        <div className="text-xs text-slate-500 mt-0.5">
          {tender.org_name} · {formatDate(tender.submission_deadline)}
        </div>
      </div>
      <div
        className={`text-xs font-bold shrink-0 px-2 py-1 rounded-lg ${isPast ? "bg-slate-200 text-slate-500" : isUrgent ? "bg-red-100 text-red-700" : isSoon ? "bg-orange-100 text-orange-700" : "bg-blue-50 text-blue-700"}`}
      >
        {label}
      </div>
    </a>
  );
}

/**
 * DeadlineTimeline — shows upcoming tender submission deadlines.
 */
export default function DeadlineTimeline() {
  const { data, isLoading } = useQuery({
    queryKey: ["deadline-timeline"],
    queryFn: async () => {
      const res = await fetch("/api/tenders?status=submission_open");
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  const tenders = (data?.items || [])
    .filter((t) => t.submission_deadline)
    .sort(
      (a, b) =>
        new Date(a.submission_deadline) - new Date(b.submission_deadline),
    )
    .slice(0, 6);

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
      <div className="p-5 border-b border-slate-100 flex items-center justify-between">
        <h3 className="font-semibold text-slate-900">Upcoming Deadlines</h3>
        <a
          href="/dashboard/tenders?status=submission_open"
          className="text-xs text-blue-600 hover:underline font-medium"
        >
          View all →
        </a>
      </div>
      <div className="p-4 space-y-2">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-16 bg-slate-100 rounded-xl" />
          ))
        ) : tenders.length === 0 ? (
          <div className="py-8 text-center text-slate-400 text-sm">
            No upcoming deadlines
          </div>
        ) : (
          tenders.map((t) => <DeadlineItem key={t.id} tender={t} />)
        )}
      </div>
    </div>
  );
}
