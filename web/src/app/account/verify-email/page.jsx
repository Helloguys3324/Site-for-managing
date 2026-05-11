import { useEffect, useMemo, useRef, useState } from "react";
import { MailCheck, RefreshCcw, ShieldAlert } from "lucide-react";

export default function VerifyEmailPage() {
  const params = useMemo(
    () => (typeof window !== "undefined" ? new URLSearchParams(window.location.search) : new URLSearchParams()),
    [],
  );
  const token = params.get("token");
  const initialEmail = params.get("email") || "";
  const [email, setEmail] = useState(initialEmail);
  const [status, setStatus] = useState(token ? "Verifying secure link..." : "");
  const [error, setError] = useState(null);
  const [devVerificationUrl, setDevVerificationUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [verified, setVerified] = useState(false);
  const verifiedTokenRef = useRef(null);

  useEffect(() => {
    if (!token) return;
    if (verifiedTokenRef.current === token) return;
    verifiedTokenRef.current = token;

    let redirectTimer;
    const verify = async () => {
      const response = await fetch("/api/security/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Verification failed");
        setStatus("");
        return;
      }
      setEmail(data.email || "");
      setVerified(true);
      setStatus("Email verified. Redirecting...");
      redirectTimer = window.setTimeout(() => {
        window.location.href = data.redirectTo || "/dashboard";
      }, 700);
    };
    verify().catch(() => {
      setStatus("");
      setError("Verification failed");
    });

    return () => {
      if (redirectTimer) window.clearTimeout(redirectTimer);
    };
  }, [token]);

  const resend = async () => {
    setLoading(true);
    setError(null);
    setDevVerificationUrl(null);
    try {
      const response = await fetch("/api/security/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to resend verification email");
      setStatus(data.alreadyVerified ? "This email is already verified." : "Verification link sent again.");
      setDevVerificationUrl(data.devVerificationUrl || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950 p-4 text-slate-900 dark:text-slate-100 transition-colors">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-xl dark:shadow-2xl transition-colors">
        <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-400 dark:text-slate-950 transition-colors">
          {verified ? <MailCheck size={28} /> : <ShieldAlert size={28} />}
        </div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white transition-colors">Verify your email</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 transition-colors">
          Dashboard access stays locked until your email address is confirmed.
        </p>

        {!token && (
          <div className="mt-6 space-y-3">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300 transition-colors">Email address</label>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              className="block w-full rounded-lg border border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-950 px-4 py-2.5 text-slate-900 dark:text-slate-100 focus:border-emerald-500 focus:ring-emerald-500 dark:focus:border-emerald-400 dark:focus:ring-emerald-400 transition-colors"
              placeholder="name@company.com"
            />
            <button
              onClick={resend}
              disabled={loading || !email}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 dark:bg-emerald-400 dark:text-slate-950 dark:hover:bg-emerald-300 disabled:opacity-50 transition-colors"
            >
              <RefreshCcw size={16} /> {loading ? "Sending..." : "Resend verification link"}
            </button>
          </div>
        )}

        {status && <div className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40 p-3 text-sm text-emerald-700 dark:text-emerald-100 transition-colors">{status}</div>}
        {error && <div className="mt-6 rounded-lg border border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/50 p-3 text-sm text-red-600 dark:text-red-200 transition-colors">{error}</div>}
        {devVerificationUrl && (
          <a href={devVerificationUrl} className="mt-4 block break-all text-sm text-emerald-600 dark:text-emerald-300 underline transition-colors">
            Dev verification link: {devVerificationUrl}
          </a>
        )}

        <div className="mt-8 flex gap-3">
          <a href="/account/signin" className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 transition-colors">
            Sign in
          </a>
          <a href="/" className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors">
            Home
          </a>
        </div>
      </div>
    </div>
  );
}
