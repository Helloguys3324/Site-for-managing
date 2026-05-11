import { cn } from "@/lib/utils";

/**
 * Card — consistent white rounded container.
 * @param {{ children: React.ReactNode, className?: string, padding?: boolean }} props
 */
export default function Card({ children, className, padding = true, href }) {
  const base = cn(
    "bg-white/95 border border-slate-200 rounded-2xl shadow-[0_1px_0_rgba(255,255,255,0.8)_inset,0_10px_24px_rgba(15,23,42,0.08)]",
    padding && "p-5",
    href && "hover:border-blue-300 hover:-translate-y-0.5 hover:shadow-[0_1px_0_rgba(255,255,255,0.8)_inset,0_16px_34px_rgba(10,132,255,0.17)] transition-all",
    className,
  );
  if (href) {
    return (
      <a href={href} className={base}>
        {children}
      </a>
    );
  }
  return <div className={base}>{children}</div>;
}
