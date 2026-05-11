import { cn } from "@/lib/utils";

/**
 * Skeleton — loading placeholder.
 */
export function Skeleton({ className }) {
  return (
    <div className={cn("bg-slate-100 rounded-lg animate-pulse", className)} />
  );
}

/**
 * SkeletonCard — card-sized skeleton.
 */
export function SkeletonCard({ count = 1 }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3"
        >
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </>
  );
}

/**
 * SkeletonTable — table-sized skeleton rows.
 */
export function SkeletonTable({ rows = 5, cols = 4 }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4 px-5 py-4 border-b border-slate-100">
          {Array.from({ length: cols }).map((__, j) => (
            <Skeleton
              key={j}
              className={cn("h-4", j === 0 ? "flex-1" : "w-24")}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export default Skeleton;
