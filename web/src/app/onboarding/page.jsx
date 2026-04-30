import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import useUser from "@/utils/useUser";

function OnboardingPage() {
  const { data: user, loading: userLoading } = useUser();
  const navigate = useNavigate();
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
      navigate("/dashboard");
    }
  }, [user, userLoading, navigate]);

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

      navigate("/dashboard");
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
    <div className="flex min-h-screen w-full items-center justify-center bg-[#F8FAFC] p-4">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-2xl rounded-xl bg-white p-10 shadow-sm border border-slate-200"
      >
        <div className="mb-10 text-center">
          <h1 className="text-3xl font-bold text-slate-900">
            Complete Your Profile
          </h1>
          <p className="mt-2 text-slate-600">
            Tell us about your organization to get started with ProcureNet.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-6">
            <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">
              Organization Details
            </h2>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">
                Legal Entity Name
              </label>
              <input
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="e.g. Ministry of Finance / ACME Corp"
                className="block w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-slate-900 focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">
                Entity Type
              </label>
              <select
                value={orgType}
                onChange={(e) => setOrgType(e.target.value)}
                className="block w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-slate-900 focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              >
                <option value="public">Public Body / Authority</option>
                <option value="private">Private Company / Legal Entity</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">
                Tax / Fiscal ID
              </label>
              <input
                required
                value={fiscalId}
                onChange={(e) => setFiscalId(e.target.value)}
                placeholder="e.g. EU123456789"
                className="block w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-slate-900 focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              />
            </div>
          </div>

          <div className="space-y-6">
            <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">
              Professional Role
            </h2>
            <div className="rounded-lg bg-slate-50 p-6 border border-slate-100">
              <p className="text-sm text-slate-600 mb-4">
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
                    className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all ${role === r.id ? "bg-blue-50 border-blue-200" : "bg-white border-slate-200 hover:border-slate-300"}`}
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
                      <div className="text-sm font-medium text-slate-900">
                        {r.label}
                      </div>
                      <div className="text-xs text-slate-500">{r.desc}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="mt-8 rounded-lg bg-red-50 p-4 text-sm text-red-500 border border-red-100">
            {error}
          </div>
        )}

        <button
          disabled={loading}
          className="mt-10 flex w-full justify-center rounded-lg bg-blue-600 px-6 py-3 text-base font-semibold text-white shadow-sm hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50 transition-all"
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
