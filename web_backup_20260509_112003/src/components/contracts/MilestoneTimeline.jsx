"use client";
import { CheckCircle2, Clock, AlertTriangle, Circle } from "lucide-react";
import { formatDate, daysUntil } from "@/lib/utils";

const STATUS_CONFIG = {
  pending: {
    icon: Circle,
    color: "text-slate-400",
    bg: "bg-slate-200",
    label: "Pending",
  },
  in_progress: {
    icon: Clock,
    color: "text-blue-500",
    bg: "bg-blue-200",
    label: "In Progress",
  },
  completed: {
    icon: CheckCircle2,
    color: "text-emerald-500",
    bg: "bg-emerald-500",
    label: "Completed",
  },
  overdue: {
    icon: AlertTriangle,
    color: "text-red-500",
    bg: "bg-red-400",
    label: "Overdue",
  },
};

function MilestoneNode({ milestone, onComplete, canManage, isLast }) {
  const config = STATUS_CONFIG[milestone.status] || STATUS_CONFIG.pending;
  const Icon = config.icon;
  const days = daysUntil(milestone.due_date);

  return (
    <div className="flex gap-4">
      {/* Timeline spine */}
      <div className="flex flex-col items-center">
        <div
          className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${milestone.status === "completed" ? "bg-emerald-500" : milestone.status === "overdue" ? "bg-red-400" : "bg-slate-200"}`}
        >
          <Icon
            size={14}
            className={
              milestone.status === "completed" || milestone.status === "overdue"
                ? "text-white"
                : config.color
            }
          />
        </div>
        {!isLast && <div className="w-0.5 flex-1 bg-slate-200 mt-2 mb-0" />}
      </div>

      {/* Content */}
      <div className={`flex-1 pb-6 ${isLast ? "" : ""}`}>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="font-medium text-slate-900">{milestone.title}</div>
            {milestone.description && (
              <div className="text-sm text-slate-500 mt-0.5">
                {milestone.description}
              </div>
            )}
            <div className="flex items-center gap-3 mt-1 flex-wrap text-xs text-slate-400">
              <span>Due: {formatDate(milestone.due_date)}</span>
              {milestone.milestone_value && (
                <span>
                  Value: €
                  {Number(milestone.milestone_value).toLocaleString("en-EU")}
                </span>
              )}
              {milestone.status === "completed" &&
                milestone.completion_date && (
                  <span className="text-emerald-600">
                    Completed: {formatDate(milestone.completion_date)}
                  </span>
                )}
              {milestone.status !== "completed" && days !== null && (
                <span
                  className={
                    days < 0
                      ? "text-red-500"
                      : days <= 3
                        ? "text-orange-500"
                        : ""
                  }
                >
                  {days < 0
                    ? `${-days}d overdue`
                    : days === 0
                      ? "Due today!"
                      : `${days}d remaining`}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                milestone.status === "completed"
                  ? "bg-emerald-100 text-emerald-700"
                  : milestone.status === "overdue"
                    ? "bg-red-100 text-red-600"
                    : milestone.status === "in_progress"
                      ? "bg-blue-100 text-blue-700"
                      : "bg-slate-100 text-slate-600"
              }`}
            >
              {config.label}
            </span>
            {canManage && milestone.status !== "completed" && (
              <button
                onClick={() => onComplete(milestone.id)}
                className="text-xs px-3 py-1 bg-emerald-50 text-emerald-600 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors"
              >
                Mark Done
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * MilestoneTimeline — vertical timeline of contract milestones.
 */
export default function MilestoneTimeline({
  milestones = [],
  onComplete,
  canManage = false,
}) {
  if (!milestones.length) {
    return (
      <div className="py-8 text-center text-slate-400 text-sm">
        No milestones defined yet
      </div>
    );
  }

  const completed = milestones.filter((m) => m.status === "completed").length;
  const progress =
    milestones.length > 0 ? (completed / milestones.length) * 100 : 0;

  return (
    <div className="space-y-4">
      {/* Progress bar */}
      <div>
        <div className="flex items-center justify-between text-sm mb-2">
          <span className="text-slate-600 font-medium">
            {completed}/{milestones.length} milestones completed
          </span>
          <span className="font-bold text-slate-900">
            {progress.toFixed(0)}%
          </span>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-2.5">
          <div
            className="bg-emerald-500 h-2.5 rounded-full transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Timeline */}
      <div className="mt-4">
        {milestones.map((m, i) => (
          <MilestoneNode
            key={m.id}
            milestone={m}
            onComplete={onComplete}
            canManage={canManage}
            isLast={i === milestones.length - 1}
          />
        ))}
      </div>
    </div>
  );
}
