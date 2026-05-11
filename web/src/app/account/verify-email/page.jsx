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
    <div className="flex min-h-screen items-center justify-center bg-slate-950 p-4 text-slate-100">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">
        <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-400 text-slate-950">
          {verified ? <MailCheck size={28} /> : <ShieldAlert size={28} />}
        </div>
        <h1 className="text-2xl font-bold text-white">Verify your email</h1>
        <p className="mt-2 text-sm text-slate-400">
          Dashboard access stays locked until your email address is confirmed.
        </p>

        {!token && (
          <div className="mt-6 space-y-3">
            <label className="text-sm font-medium text-slate-300">Email address</label>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              className="block w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 text-slate-100 focus:border-emerald-400 focus:ring-emerald-400"
              placeholder="name@company.com"
            />
            <button
              onClick={resend}
              disabled={loading || !email}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-300 disabled:opacity-50"
            >
              <RefreshCcw size={16} /> {loading ? "Sending..." : "Resend verification link"}
            </button>
          </div>
        )}

        {status && <div className="mt-6 rounded-lg border border-emerald-800 bg-emerald-950/40 p-3 text-sm text-emerald-100">{status}</div>}
        {error && <div className="mt-6 rounded-lg border border-red-900 bg-red-950/50 p-3 text-sm text-red-200">{error}</div>}
        {devVerificationUrl && (
          <a href={devVerificationUrl} className="mt-4 block break-all text-sm text-emerald-300 underline">
            Dev verification link: {devVerificationUrl}
          </a>
        )}

        <div className="mt-8 flex gap-3">
          <a href="/account/signin" className="rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-slate-950">
            Sign in
          </a>
          <a href="/" className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-800">
            Home
          </a>
        </div>
      </div>
    </div>
  );
}
