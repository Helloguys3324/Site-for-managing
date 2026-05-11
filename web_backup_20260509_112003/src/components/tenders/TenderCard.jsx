import { Clock, Euro, ChevronRight } from "lucide-react";
import StatusBadge from "@/components/shared/StatusBadge";
import { formatCurrency, formatDate, daysUntil } from "@/lib/utils";

/**
 * TenderCard — compact card for tender list views.
 */
export default function TenderCard({ tender }) {
  const days = daysUntil(tender.submission_deadline);
  const isUrgent = days !== null && days >= 0 && days <= 3;

  return (
    <a
      href={`/dashboard/tenders/${tender.id}`}
      className="block bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:border-blue-300 hover:shadow-md transition-all group"
    >
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-2">
            <StatusBadge status={tender.status} />
            <span className="text-xs font-mono text-slate-400">
              {tender.reference_number}
            </span>
          </div>
          <h3 className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors truncate">
            {tender.title}
          </h3>
          {tender.description && (
            <p className="text-sm text-slate-500 mt-1 line-clamp-2">
              {tender.description}
            </p>
          )}
          <div className="flex items-center gap-4 mt-3 flex-wrap">
            <span className="flex items-center gap-1 text-xs text-slate-500">
              <Euro size={12} /> {formatCurrency(tender.estimated_value)}
            </span>
            {tender.org_name && (
              <span className="text-xs text-slate-400">{tender.org_name}</span>
            )}
          </div>
        </div>
        <div className="flex flex-col items-end gap-2 shrink-0">
          <ChevronRight
            size={18}
            className="text-slate-300 group-hover:text-blue-400 transition-colors"
          />
          {tender.submission_deadline && (
            <div
              className={`flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-lg ${isUrgent ? "bg-red-50 text-red-600" : "bg-slate-50 text-slate-500"}`}
            >
              <Clock size={11} />
              {days === null
                ? "—"
                : days < 0
                  ? "Closed"
                  : days === 0
                    ? "Today!"
                    : `${days}d`}
            </div>
          )}
          {tender.submission_deadline && (
            <span className="text-xs text-slate-400">
              {formatDate(tender.submission_deadline)}
            </span>
          )}
        </div>
      </div>
    </a>
  );
}
