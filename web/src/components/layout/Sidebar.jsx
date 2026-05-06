import { useState, useEffect } from "react";
import { useLocation } from "react-router";
import useUser from "@/utils/useUser";
import { motion } from "motion/react";
import {
  LayoutDashboard,
  FileText,
  Gavel,
  ClipboardCheck,
  FileSignature,
  BarChart3,
  Search,
  ShieldCheck,
  Inbox,
  Settings,
  LogOut,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

const NAV_ITEMS = [
  {
    name: "Overview",
    icon: LayoutDashboard,
    href: "/dashboard",
    roles: ["admin", "procurement_officer", "evaluator", "bidder", "auditor", "contract_manager", "viewer"],
  },
  {
    name: "Procurement Plans",
    icon: FileText,
    href: "/dashboard/plans",
    roles: ["admin", "procurement_officer", "auditor"],
  },
  {
    name: "Tenders",
    icon: Gavel,
    href: "/dashboard/tenders",
    roles: ["admin", "procurement_officer", "evaluator", "bidder", "auditor", "contract_manager"],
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
    roles: ["admin", "procurement_officer", "bidder", "contract_manager", "auditor"],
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
    name: "Audit Log",
    icon: ShieldCheck,
    href: "/dashboard/audit",
    roles: ["admin", "auditor"],
  },
];

/**
 * Sidebar — collapsible navigation with role-aware menu items.
 *
 * Uses React Router's useLocation for reactive route matching
 * instead of window.location (fixes stale active state).
 */
export default function Sidebar({ isOpen, onToggle }) {
  const { data: user } = useUser();
  const location = useLocation();
  const currentPath = location?.pathname || "";

  const filteredNav = NAV_ITEMS.filter(
    (item) => !item.roles || item.roles.includes(user?.role),
  );

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-30 lg:hidden animate-fade-in"
          onClick={onToggle}
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-40 h-screen bg-white border-r border-slate-200 transition-all duration-300 ease-in-out flex flex-col ${
          isOpen ? "w-64" : "w-0 lg:w-20"
        } ${isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        {/* Logo */}
        <div className="flex items-center justify-between h-14 px-4 border-b border-slate-100 shrink-0">
          {isOpen ? (
            <a href="/dashboard" className="flex items-center gap-2.5 group">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center text-white font-bold text-sm shadow-sm group-hover:shadow-md transition-shadow">
                P
              </div>
              <span className="text-lg font-bold tracking-tight">
                <span className="text-blue-600">Procure</span>
                <span className="text-slate-800">Net</span>
              </span>
            </a>
          ) : (
            <a href="/dashboard" className="mx-auto">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center text-white font-bold text-sm shadow-sm hover:shadow-md transition-shadow">
                P
              </div>
            </a>
          )}
          <button
            onClick={onToggle}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors lg:hidden"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {filteredNav.map((item) => {
            const isActive =
              currentPath === item.href ||
              (item.href !== "/dashboard" && currentPath.startsWith(item.href + "/")) ||
              (item.href !== "/dashboard" && currentPath === item.href);
            return (
              <a
                key={item.name}
                href={item.href}
                title={!isOpen ? item.name : undefined}
                className={`nav-link relative ${isActive ? "text-blue-700 font-medium" : "text-slate-600 hover:text-slate-900"} ${
                  !isOpen ? "justify-center px-0" : ""
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="sidebar-active-indicator"
                    className="absolute inset-0 bg-blue-50 rounded-lg z-0"
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
                <item.icon size={20} className={`shrink-0 z-10 ${isActive ? "text-blue-600" : ""}`} />
                {isOpen && <span className="z-10">{item.name}</span>}
              </a>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-3 border-t border-slate-100 space-y-0.5 shrink-0">
          <a
            href="/dashboard/settings"
            title={!isOpen ? "Settings" : undefined}
            className={`nav-link ${currentPath === "/dashboard/settings" ? "active" : ""} ${
              !isOpen ? "justify-center px-0" : ""
            }`}
          >
            <Settings size={20} />
            {isOpen && <span>Settings</span>}
          </a>
          <a
            href="/account/logout"
            className={`nav-link text-red-500 hover:text-red-600 hover:bg-red-50 ${
              !isOpen ? "justify-center px-0" : ""
            }`}
          >
            <LogOut size={20} />
            {isOpen && <span>Log out</span>}
          </a>
        </div>

        {/* Collapse toggle (desktop) */}
        <button
          onClick={onToggle}
          className="hidden lg:flex absolute -right-3 top-20 w-6 h-6 bg-white border border-slate-200 rounded-full items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-50 shadow-sm transition-colors z-50"
        >
          {isOpen ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
        </button>
      </aside>
    </>
  );
}
