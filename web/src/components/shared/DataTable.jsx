"use client";
import { useState } from "react";
import { ChevronUp, ChevronDown, ChevronsUpDown } from "lucide-react";
import Pagination from "./Pagination";
import { SkeletonTable } from "./Skeleton";
import EmptyState from "./EmptyState";
import { cn, sortBy } from "@/lib/utils";

/**
 * DataTable — generic sortable, paginated table.
 *
 * @param {{
 *   columns: Array<{ key: string, label: string, render?: (row: any) => React.ReactNode, align?: "left"|"right"|"center", sortable?: boolean }>,
 *   data: any[],
 *   loading?: boolean,
 *   pageSize?: number,
 *   emptyIcon?: any,
 *   emptyTitle?: string,
 *   emptyDescription?: string,
 *   onRowClick?: (row: any) => void,
 *   className?: string,
 * }} props
 */
export default function DataTable({
  columns,
  data = [],
  loading = false,
  pageSize = 20,
  emptyIcon,
  emptyTitle = "No results",
  emptyDescription,
  onRowClick,
  className,
}) {
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState("asc");
  const [page, setPage] = useState(1);

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
    setPage(1);
  };

  const sorted = sortKey ? sortBy(data, sortKey, sortDir) : data;
  const totalPages = Math.ceil(sorted.length / pageSize);
  const paged = sorted.slice((page - 1) * pageSize, page * pageSize);

  const SortIcon = ({ colKey }) => {
    if (sortKey !== colKey)
      return <ChevronsUpDown size={14} className="text-slate-300" />;
    return sortDir === "asc" ? (
      <ChevronUp size={14} className="text-blue-600" />
    ) : (
      <ChevronDown size={14} className="text-blue-600" />
    );
  };

  return (
    <div
      className={cn(
        "bg-white/95 border border-slate-200 rounded-2xl shadow-[0_1px_0_rgba(255,255,255,0.8)_inset,0_10px_24px_rgba(15,23,42,0.08)] overflow-hidden",
        className,
      )}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50/85 border-b border-slate-100">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    "px-5 py-3 font-medium text-slate-600 whitespace-nowrap",
                    col.align === "right"
                      ? "text-right"
                      : col.align === "center"
                        ? "text-center"
                        : "text-left",
                    col.sortable &&
                      "cursor-pointer select-none hover:text-slate-900",
                  )}
                  onClick={col.sortable ? () => handleSort(col.key) : undefined}
                >
                  <div
                    className={cn(
                      "flex items-center gap-1",
                      col.align === "right" && "justify-end",
                    )}
                  >
                    {col.label}
                    {col.sortable && <SortIcon colKey={col.key} />}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
            <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={columns.length}>
                  <SkeletonTable rows={5} cols={columns.length} />
                </td>
              </tr>
            ) : paged.length === 0 ? (
              <tr>
                <td colSpan={columns.length}>
                  <EmptyState
                    icon={emptyIcon}
                    title={emptyTitle}
                    description={emptyDescription}
                  />
                </td>
              </tr>
            ) : (
              paged.map((row, i) => (
                <tr
                  key={row.id ?? i}
                  className={cn(
                    "hover:bg-blue-50/45 transition-colors",
                    onRowClick && "cursor-pointer",
                  )}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={cn(
                        "px-5 py-4 text-slate-700",
                        col.align === "right"
                          ? "text-right"
                          : col.align === "center"
                            ? "text-center"
                            : "text-left",
                      )}
                    >
                      {col.render
                        ? col.render(row)
                        : String(row[col.key] ?? "—")}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {!loading && data.length > pageSize && (
        <div className="px-5 py-4 border-t border-slate-100">
          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
            total={data.length}
            pageSize={pageSize}
          />
        </div>
      )}
    </div>
  );
}
