"use client";
import { useEffect, useRef } from "react";
import {
  LayoutDashboard,
  FileText,
  Gavel,
  ClipboardCheck,
  FileSignature,
  BarChart3,
  Search,
  Settings,
  LogOut,
  ShieldCheck,
  Inbox,
  X,
} from "lucide-react";
import useUser from "@/utils/useUser";

const NAV_ITEMS = [
  { name: "Overview", icon: LayoutDashboard, href: "/dashboard", roles: ["*"] },
  {
    name: "Plans",
    icon: FileText,
    href: "/dashboard/plans",
    roles: ["admin", "procurement_officer", "auditor"],
  },
  {
    name: "Tenders",
    icon: Gavel,
    href: "/dashboard/tenders",
    roles: [
      "admin",
      "procurement_officer",
      "evaluator",
      "bidder",
      "auditor",
      "contract_manager",
    ],
  },
  {
    name: "My Offers",
    icon: Inbox,
    href: "/dashboard/offers",
    roles: ["bidder"],
  },
  {
    name: "Evaluation",
    icon: ClipboardCheck,
    href: "/dashboard/evaluation",
    roles: ["admin", "procurement_officer", "evaluator"],
  },
  {
    name: "Contracts",
    icon: FileSignature,
    href: "/dashboard/contracts",
    roles: [
      "admin",
      "procurement_officer",
      "bidder",
      "contract_manager",
      "auditor",
    ],
  },
  {
    name: "Marketplace",
    icon: Search,
    href: "/dashboard/search",
    roles: ["bidder", "viewer", "admin", "procurement_officer"],
  },
  {
    name: "Reports",
    icon: BarChart3,
    href: "/dashboard/reports",
    roles: ["admin", "procurement_officer", "auditor"],
  },
  {
    name: "Audit",
    icon: ShieldCheck,
    href: "/dashboard/audit",
    roles: ["admin", "auditor"],
  },
];

/**
 * MobileNav — slide-in drawer navigation for small screens.
 * @param {{ open: boolean, onClose: () => void }} props
 */
export default function MobileNav({ open, onClose }) {
  const { data: user } = useUser();
  const drawerRef = useRef(null);
  const currentPath =
    typeof window !== "undefined" ? window.location.pathname : "";

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, onClose]);

  // Prevent body scroll when open
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const filteredNav = NAV_ITEMS.filter(
    (item) => item.roles.includes("*") || item.roles.includes(user?.role),
  );

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div
        className="absolute inset-0"
        style={{ backgroundColor: "rgba(15,23,42,0.5)" }}
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        ref={drawerRef}
        className="relative w-72 max-w-[80vw] h-full bg-white/95 border-r border-slate-200 flex flex-col shadow-[0_1px_0_rgba(255,255,255,0.75)_inset,0_24px_46px_rgba(15,23,42,0.22)] backdrop-blur"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <span className="text-xl font-bold text-blue-600">ProcureNet</span>
          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-blue-50 transition-colors"
          >
            <X size={18} className="text-slate-600" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {filteredNav.map((item) => {
            const isActive =
              currentPath === item.href ||
              (item.href !== "/dashboard" && currentPath.startsWith(item.href));
            return (
              <a
                key={item.name}
                href={item.href}
                onClick={onClose}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${isActive ? "bg-blue-100/80 text-blue-700 border border-blue-200/80" : "text-slate-600 hover:bg-blue-50/60"}`}
              >
                <item.icon size={18} />
                {item.name}
              </a>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="border-t border-slate-100 px-3 py-3 space-y-1">
          <a
            href="/dashboard/settings"
            onClick={onClose}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-600 hover:bg-blue-50/60 transition-colors"
          >
            <Settings size={18} /> Settings
          </a>
          <a
            href="/account/logout"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-red-600 hover:bg-red-50 transition-colors"
          >
            <LogOut size={18} /> Sign out
          </a>
        </div>
      </div>
    </div>
  );
}
