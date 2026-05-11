"use client";
import { useState, useRef, useEffect } from "react";
import {
  Bell,
  User,
  LogOut,
  Settings,
  ChevronDown,
  CheckCheck,
} from "lucide-react";
import useUser from "@/utils/useUser";
import { useNotifications, useMarkAllRead } from "@/hooks/useNotifications";
import { formatRelativeTime, initials } from "@/lib/utils";
import ThemeToggle from "@/components/shared/ThemeToggle";

function NotificationPanel({ onClose }) {
  const { data } = useNotifications({ limit: 15 });
  const markAll = useMarkAllRead();
  const items = data?.items || [];

  return (
    <div className="absolute right-0 top-full mt-2 w-96 bg-white/95 border border-slate-200 rounded-2xl shadow-[0_1px_0_rgba(255,255,255,0.75)_inset,0_18px_38px_rgba(15,23,42,0.16)] overflow-hidden z-50 backdrop-blur">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
        <div className="font-semibold text-slate-900 text-sm">
          Notifications
        </div>
        {data?.unread_count > 0 && (
          <button
            onClick={() => markAll.mutate()}
            disabled={markAll.isPending}
            className="flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
          >
            <CheckCheck size={13} /> Mark all read
          </button>
        )}
      </div>
      <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
        {items.length === 0 ? (
          <div className="py-8 text-center text-slate-400 text-sm">
            <Bell size={20} className="mx-auto mb-2 text-slate-300" />
            No notifications
          </div>
        ) : (
          items.map((n) => (
            <div
              key={n.id}
              className={`px-4 py-3 hover:bg-blue-50/45 transition-colors ${n.is_read ? "" : "bg-blue-50/55"}`}
            >
              <div
                className={`text-sm font-medium ${n.is_read ? "text-slate-700" : "text-slate-900"}`}
              >
                {n.title}
              </div>
              {n.body && (
                <div className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                  {n.body}
                </div>
              )}
              <div className="text-xs text-slate-400 mt-1">
                {formatRelativeTime(n.created_at)}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/**
 * Header — top bar with notification bell and user menu.
 */
export default function Header({ onMenuClick }) {
  const { data: user } = useUser();
  const { data: notifData } = useNotifications({ unreadOnly: true, limit: 1 });
  const unreadCount = notifData?.unread_count || 0;

  const [showNotifs, setShowNotifs] = useState(false);
  const [showUser, setShowUser] = useState(false);
  const notifsRef = useRef(null);
  const userRef = useRef(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e) => {
      if (notifsRef.current && !notifsRef.current.contains(e.target))
        setShowNotifs(false);
      if (userRef.current && !userRef.current.contains(e.target))
        setShowUser(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <header className="h-14 bg-white/90 border-b border-slate-200 flex items-center px-4 gap-3 shrink-0 sticky top-0 z-30 backdrop-blur">
      {onMenuClick && (
        <button
          onClick={onMenuClick}
          className="p-2 rounded-xl text-slate-500 hover:bg-blue-50 transition-colors lg:hidden"
        >
          <svg
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      )}
      <div className="flex-1" />
      <ThemeToggle />

      {/* Notification bell */}
      <div ref={notifsRef} className="relative">
        <button
          onClick={() => {
            setShowNotifs((v) => !v);
            setShowUser(false);
          }}
          className="relative p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-blue-50 transition-colors"
        >
          <Bell size={20} />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>
        {showNotifs && (
          <NotificationPanel onClose={() => setShowNotifs(false)} />
        )}
      </div>

      {/* User menu */}
      <div ref={userRef} className="relative">
        <button
          onClick={() => {
            setShowUser((v) => !v);
            setShowNotifs(false);
          }}
          className="flex items-center gap-2.5 pl-3 pr-2 py-1.5 rounded-xl hover:bg-blue-50 transition-colors"
        >
          <div className="w-7 h-7 rounded-full bg-gradient-to-b from-[#2f97ff] to-[#0a84ff] text-white flex items-center justify-center text-xs font-bold uppercase shadow-sm">
            {initials(user?.name || user?.email)}
          </div>
          <div className="hidden sm:block text-left">
            <div className="text-sm font-medium text-slate-800 leading-none">
              {user?.org_name || user?.name || user?.email?.split("@")[0]}
            </div>
            <div className="text-xs text-slate-400 capitalize leading-none mt-0.5">
              {user?.role?.replace(/_/g, " ")}
            </div>
          </div>
          <ChevronDown size={14} className="text-slate-400" />
        </button>

        {showUser && (
          <div className="absolute right-0 top-full mt-2 w-52 bg-white/95 border border-slate-200 rounded-2xl shadow-[0_1px_0_rgba(255,255,255,0.75)_inset,0_18px_38px_rgba(15,23,42,0.16)] overflow-hidden z-50 backdrop-blur">
            <div className="px-4 py-3 border-b border-slate-100">
              {user?.org_name && (
                <div className="text-sm font-semibold text-slate-800 leading-tight">
                  {user.org_name}
                </div>
              )}
              <div className={`text-xs mt-0.5 ${user?.org_name ? "text-slate-500" : "text-sm font-medium text-slate-800"}`}>
                {user?.name || "User"}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">{user?.email}</div>
            </div>
            <div className="py-1">
              <a
                href="/dashboard/settings"
                onClick={() => setShowUser(false)}
                className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-blue-50/45 transition-colors"
              >
                <Settings size={15} className="text-slate-400" /> Settings
              </a>
              <a
                href="/account/logout"
                className="flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
              >
                <LogOut size={15} /> Sign out
              </a>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
