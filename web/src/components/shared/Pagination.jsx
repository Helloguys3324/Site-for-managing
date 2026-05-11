import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * Pagination — prev/next + page numbers for any list.
 * @param {{ page: number, totalPages: number, onPageChange: (p: number) => void, total?: number, pageSize?: number }} props
 */
export default function Pagination({
  page,
  totalPages,
  onPageChange,
  total,
  pageSize,
}) {
  if (totalPages <= 1) return null;

  const pages = [];
  const delta = 2;
  const left = Math.max(2, page - delta);
  const right = Math.min(totalPages - 1, page + delta);

  pages.push(1);
  if (left > 2) pages.push("...");
  for (let i = left; i <= right; i++) pages.push(i);
  if (right < totalPages - 1) pages.push("...");
  if (totalPages > 1) pages.push(totalPages);

  return (
    <div className="flex items-center justify-between flex-wrap gap-3">
      <div className="text-sm text-slate-500">
        {total !== undefined && pageSize !== undefined
          ? `${Math.min((page - 1) * pageSize + 1, total)}–${Math.min(page * pageSize, total)} of ${total}`
          : `Page ${page} of ${totalPages}`}
      </div>
      <div className="flex items-center gap-1">
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-blue-50/60 disabled:opacity-40"
        >
          <ChevronLeft size={16} />
        </button>
        {pages.map((p, i) =>
          p === "..." ? (
            <span
              key={`ellipsis-${i}`}
              className="px-3 py-1.5 text-sm text-slate-400"
            >
              …
            </span>
          ) : (
            <button
              key={p}
              onClick={() => onPageChange(p)}
              className={`min-w-[36px] h-9 rounded-xl text-sm font-semibold transition-all ${p === page ? "bg-gradient-to-b from-[#2f97ff] to-[#0a84ff] border border-[#0067c8] text-white shadow-[0_1px_0_rgba(255,255,255,0.24)_inset,0_10px_20px_rgba(10,132,255,0.27)]" : "border border-slate-200 text-slate-700 hover:bg-blue-50/60"}`}
            >
              {p}
            </button>
          ),
        )}
        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-blue-50/60 disabled:opacity-40"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
