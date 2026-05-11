"use client";
import { ChevronRight, Home } from "lucide-react";

/**
 * Breadcrumb — simple path breadcrumb.
 * @param {{ crumbs: Array<{ label: string, href?: string }> }} props
 */
export default function Breadcrumb({ crumbs = [] }) {
  const all = [{ label: "Dashboard", href: "/dashboard" }, ...crumbs];
  return (
    <nav className="flex items-center gap-1 text-xs text-slate-500">
      {all.map((crumb, i) => (
        <span key={i} className="flex items-center gap-1">
          {i > 0 && <ChevronRight size={12} className="text-slate-300" />}
          {crumb.href && i < all.length - 1 ? (
            <a
              href={crumb.href}
              className="hover:text-blue-600 transition-colors"
            >
              {i === 0 ? <Home size={13} /> : crumb.label}
            </a>
          ) : (
            <span
              className={
                i === all.length - 1 ? "font-medium text-slate-700" : ""
              }
            >
              {i === 0 ? <Home size={13} /> : crumb.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}
