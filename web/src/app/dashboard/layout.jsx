import { useState, useEffect } from "react";
import { useLocation } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import useUser from "@/utils/useUser";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";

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
    return () => mq.removeEventListener("change", handler);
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
        <motion.div
          className="flex flex-col items-center gap-4"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
        >
          <motion.div
            className="h-12 w-12 rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center text-white font-bold shadow-lg"
            animate={{
              rotateY: [0, 180, 180, 0, 0],
              scale: [1, 1.1, 1, 1.1, 1]
            }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          >
            P
          </motion.div>
          <div className="flex items-center gap-1.5">
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                className="w-2 h-2 rounded-full bg-blue-500"
                animate={{ y: [0, -6, 0] }}
                transition={{
                  duration: 0.8,
                  repeat: Infinity,
                  delay: i * 0.15,
                  ease: "easeInOut"
                }}
              />
            ))}
          </div>
          <p className="text-sm text-slate-400 font-medium tracking-wide">Authenticating...</p>
        </motion.div>
      </div>
    );
  }

  // Redirect to onboarding if not complete
  if (user && (!user.role || !user.org_id)) {
    if (typeof window !== "undefined") {
      window.location.href = "/onboarding";
    }
    return null;
  }

  return (
    <div className="min-h-screen bg-[var(--surface-bg)]">
      {/* Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen((v) => !v)}
      />

      {/* Main content area */}
      <div
        className={`transition-all duration-300 ${
          sidebarOpen ? "lg:ml-64" : "lg:ml-20"
        }`}
      >
        {/* Header — notification bell + user menu */}
        <Header onMenuClick={() => setSidebarOpen((v) => !v)} />

        {/* Page content */}
        <AnimatePresence mode="wait">
          <motion.main
            key={location.pathname}
            className="p-4 sm:p-6 max-w-7xl mx-auto"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.main>
        </AnimatePresence>
      </div>
    </div>
  );
}

export default DashboardLayout;
