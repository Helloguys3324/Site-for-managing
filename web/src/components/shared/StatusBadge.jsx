import { STATUS_BADGE_CLASSES } from "@/lib/constants";
import { humanize } from "@/lib/utils";

/**
 * StatusBadge — color-coded pill for any entity status.
 * @param {{ status: string, size?: "sm"|"md" }} props
 */
export default function StatusBadge({ status, size = "sm" }) {
  if (!status) return null;
  const colorClass =
    STATUS_BADGE_CLASSES[status] || "bg-slate-100 text-slate-600";
  const sizeClass = size === "md" ? "px-3 py-1 text-sm" : "px-2 py-0.5 text-xs";
  return (
    <span
      className={`inline-flex items-center rounded-full font-semibold capitalize ${colorClass} ${sizeClass}`}
    >
      {humanize(status)}
    </span>
  );
}
