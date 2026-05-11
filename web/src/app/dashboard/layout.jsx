import { useState, useEffect } from "react";
import { useLocation } from "react-router";
import useUser from "@/utils/useUser";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import "./dashboard-ios.css";

function DashboardLayout({ children }) {
  const { data: user, loading } = useUser();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const location = useLocation();

  // Auto-collapse sidebar on mobile, expand on desktop
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const handler = (e) => setSidebarOpen(e.matches);
    handler(mq); // initial
    mq.addEventListener("change", handler);
    
    // Handle bfcache back button after logout
    const handlePageShow = (e) => {
      if (e.persisted || localStorage.getItem("mock_logged_out") === "true") {
        if (!localStorage.getItem("procurenet_session") && localStorage.getItem("mock_logged_out") === "true") {
           window.location.replace("/account/signin");
        }
      }
    };
    window.addEventListener("pageshow", handlePageShow);
    
    return () => {
      mq.removeEventListener("change", handler);
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, []);

  // Close mobile sidebar on navigation
  useEffect(() => {
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  }, [location.pathname]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[var(--surface-bg)]">
        <div className="flex flex-col items-center gap-3 animate-fade-in">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center text-white font-bold shadow-lg">
            P
          </div>
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-bounce" style={{ animationDelay: "0ms" }} />
            <div className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-bounce" style={{ animationDelay: "150ms" }} />
            <div className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-bounce" style={{ animationDelay: "300ms" }} />
          </div>
          <p className="text-sm text-slate-400 font-medium">Loading session…</p>
        </div>
      </div>
    );
  }

  // Redirect to login if unauthenticated
  if (!user) {
    if (typeof window !== "undefined") {
      window.location.replace("/account/signin");
    }
    return null;
  }

  if (!user.isVerified && user.role !== "admin") {
    if (typeof window !== "undefined") {
      window.location.replace(`/account/verify-email?email=${encodeURIComponent(user.email || "")}`);
    }
    return null;
  }

  // Redirect to onboarding if not complete
  if (user && (!user.role || !user.org_id)) {
    if (typeof window !== "undefined") {
      window.location.replace("/onboarding");
    }
    return null;
  }

  return (
    <div className="dashboard-shell min-h-screen bg-[var(--surface-bg)]">
      {/* Sidebar */}
      <div className="print:hidden">
        <Sidebar
          isOpen={sidebarOpen}
          onToggle={() => setSidebarOpen((v) => !v)}
        />
      </div>

      {/* Main content area */}
      <div
        className={`transition-all duration-300 ${
          sidebarOpen ? "lg:ml-64" : "lg:ml-20"
        }`}
      >
        {/* Header — notification bell + user menu */}
        <div className="print:hidden">
          <Header onMenuClick={() => setSidebarOpen((v) => !v)} />
        </div>

        {/* Page content */}
        <main className="dashboard-main p-4 sm:p-6 max-w-7xl mx-auto animate-fade-in">
          {children}
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;
