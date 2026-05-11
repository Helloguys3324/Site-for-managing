import { useState, useEffect } from "react";
import useUser from "@/utils/useUser";
import useAuth from "@/utils/useAuth";

function OnboardingPage() {
  const { data: user, loading: userLoading } = useUser();
  const { signOut } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [orgName, setOrgName] = useState("");
  const [orgType, setOrgType] = useState("public");
  const [fiscalId, setFiscalId] = useState("");
  const [role, setRole] = useState("bidder");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const pendingRole = localStorage.getItem("pendingRole");
      if (pendingRole) setRole(pendingRole);
    }
  }, []);

  // Redirect if already onboarded
  useEffect(() => {
    if (!userLoading && user?.role && user?.org_id) {
      window.location.href = "/dashboard";
    }
  }, [user, userLoading]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orgName, orgType, fiscalId, role }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Onboarding failed");
      }

      // Cleanup
      if (typeof window !== "undefined") {
        localStorage.removeItem("pendingRole");
      }

      window.location.href = "/dashboard";
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  if (userLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        Loading...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-slate-50 dark:bg-slate-950 p-4 transition-colors">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 p-8 md:p-10 shadow-xl dark:shadow-2xl border border-slate-200 dark:border-slate-800 transition-colors"
      >
        <div className="mb-10 text-center relative">
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/account/signin", redirect: true })}
            className="absolute -top-4 -right-4 md:-top-6 md:-right-6 text-xs font-medium text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 transition-colors"
          >
            Sign out
          </button>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            Complete Your Profile
          </h1>
          <p className="mt-2 text-slate-600 dark:text-slate-400">
            Tell us about your organization to get started with ProcureNet.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-6">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white uppercase tracking-wider">
              Organization Details
            </h2>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Legal Entity Name
              </label>
              <input
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="e.g. Ministry of Finance / ACME Corp"
                className="block w-full rounded-lg border border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-950 px-4 py-2 text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:ring-blue-500 dark:focus:border-blue-400 dark:focus:ring-blue-400 sm:text-sm transition-colors"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Entity Type
              </label>
              <select
                value={orgType}
                onChange={(e) => setOrgType(e.target.value)}
                className="block w-full rounded-lg border border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-950 px-4 py-2 text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:ring-blue-500 dark:focus:border-blue-400 dark:focus:ring-blue-400 sm:text-sm transition-colors"
              >
                <option value="public">Public Body / Authority</option>
                <option value="private">Private Company / Legal Entity</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Tax / Fiscal ID
              </label>
              <input
                required
                value={fiscalId}
                onChange={(e) => setFiscalId(e.target.value)}
                placeholder="e.g. EU123456789"
                className="block w-full rounded-lg border border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-950 px-4 py-2 text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:ring-blue-500 dark:focus:border-blue-400 dark:focus:ring-blue-400 sm:text-sm transition-colors"
              />
            </div>
          </div>

          <div className="space-y-6">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white uppercase tracking-wider">
              Professional Role
            </h2>
            <div className="rounded-lg bg-slate-50 dark:bg-slate-950 p-6 border border-slate-100 dark:border-slate-800 transition-colors">
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                Your role determines your permissions within the procurement
                cycle.
              </p>
              <div className="space-y-3">
                {[
                  {
                    id: "bidder",
                    label: "Bidder",
                    desc: "Participate in tenders and submit offers.",
                  },
                  {
                    id: "procurement_officer",
                    label: "Procurement Officer",
                    desc: "Manage plans and publish tenders.",
                  },
                  {
                    id: "evaluator",
                    label: "Technical Evaluator",
                    desc: "Score and review submitted bids.",
                  },
                  {
                    id: "auditor",
                    label: "Auditor",
                    desc: "Full read access for transparency.",
                  },
                ].map((r) => (
                  <label
                    key={r.id}
                    className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all ${role === r.id ? "bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800" : "bg-white border-slate-200 hover:border-slate-300 dark:bg-slate-900 dark:border-slate-800 dark:hover:border-slate-700"}`}
                  >
                    <input
                      type="radio"
                      name="role"
                      value={r.id}
                      checked={role === r.id}
                      onChange={(e) => setRole(e.target.value)}
                      className="mt-1 h-4 w-4 text-blue-600 border-slate-300 focus:ring-blue-500"
                    />
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-white">
                        {r.label}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{r.desc}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="mt-8 rounded-lg bg-red-50 dark:bg-red-950/50 p-4 text-sm text-red-600 dark:text-red-200 border border-red-100 dark:border-red-900">
            {error}
          </div>
        )}

        <button
          disabled={loading}
          className="mt-10 flex w-full justify-center rounded-lg bg-blue-600 px-6 py-3 text-base font-semibold text-white shadow-sm hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50 transition-all dark:bg-blue-500 dark:hover:bg-blue-400"
        >
          {loading
            ? "Finalizing Profile..."
            : "Complete Setup & Enter Dashboard"}
        </button>
      </form>
    </div>
  );
}

export default OnboardingPage;
