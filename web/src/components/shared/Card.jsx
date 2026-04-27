import { cn } from "@/lib/utils";

/**
 * Card — consistent white rounded container.
 * @param {{ children: React.ReactNode, className?: string, padding?: boolean }} props
 */
export default function Card({ children, className, padding = true, href }) {
  const base = cn(
    "bg-white border border-slate-200 rounded-xl shadow-sm",
    padding && "p-5",
    href && "hover:border-blue-300 hover:shadow-md transition-all",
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
