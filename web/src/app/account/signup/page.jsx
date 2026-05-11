import { useEffect, useMemo, useState } from "react";
import useAuth from "@/utils/useAuth";
import { ShieldCheck, RefreshCcw, MailCheck } from "lucide-react";

const passwordRules = [
  ["10+ characters", (value) => value.length >= 10],
  ["Uppercase letter", (value) => /[A-Z]/.test(value)],
  ["Lowercase letter", (value) => /[a-z]/.test(value)],
  ["Number", (value) => /[0-9]/.test(value)],
  ["Symbol", (value) => /[^A-Za-z0-9]/.test(value)],
];

function SignupPage() {
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("bidder");
  const [challenge, setChallenge] = useState(null);
  const [challengeAnswer, setChallengeAnswer] = useState("");
  const [devVerificationUrl, setDevVerificationUrl] = useState(null);

  const { signUpWithCredentials } = useAuth();
  const passedRules = useMemo(
    () => passwordRules.map(([label, test]) => [label, test(password)]),
    [password],
  );

  const loadChallenge = async () => {
    setChallengeAnswer("");
    const response = await fetch("/api/security/bot-challenge", { method: "POST" });
    setChallenge(await response.json());
  };

  useEffect(() => {
    loadChallenge().catch(() => setError("Unable to start the security check"));
  }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!email || !password || !challengeAnswer) {
      setError("Please fill in all fields");
      setLoading(false);
      return;
    }
    if (passedRules.some(([, passed]) => !passed)) {
      setError("Password does not meet the security policy");
      setLoading(false);
      return;
    }

    try {
      localStorage.setItem("pendingRole", role);

      const result = await signUpWithCredentials({
        email,
        name,
        password,
        role,
        challengeId: challenge?.id,
        challengeAnswer,
      });
      setSuccess(result.message || "Verification link sent. Check your email.");
      setDevVerificationUrl(result.devVerificationUrl || null);
      setPassword("");
      setChallengeAnswer("");
      await loadChallenge();
    } catch (err) {
      setError(err.message || "Registration failed. Please try again.");
      await loadChallenge().catch(() => {});
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-slate-950 p-4 text-slate-100">
      <form
        noValidate
        onSubmit={onSubmit}
        className="w-full max-w-2xl rounded-2xl bg-slate-900 p-6 shadow-2xl border border-slate-800"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500 text-slate-950">
              <ShieldCheck size={28} />
            </div>
            <h1 className="text-2xl font-bold text-white">Create verified account</h1>
            <p className="mt-2 text-sm text-slate-400">
              Email verification is required before dashboard access.
            </p>
          </div>
          <a href="/" className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:bg-slate-800">
            Home
          </a>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300">
              Account Type
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="block w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 text-slate-100 focus:border-emerald-400 focus:ring-emerald-400 sm:text-sm"
            >
              <option value="bidder">Bidder (Supplier)</option>
              <option value="procurement_officer">Procurement Officer</option>
              <option value="evaluator">Technical Evaluator</option>
              <option value="auditor">Audit / Regulatory Body</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300">Full Name</label>
            <input
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Elena Procurement"
              className="block w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 text-slate-100 focus:border-emerald-400 focus:ring-emerald-400 sm:text-sm"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300">
              Email Address
            </label>
            <input
              required
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="block w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 text-slate-100 focus:border-emerald-400 focus:ring-emerald-400 sm:text-sm"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300">
              Password
            </label>
            <input
              required
              name="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="block w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 text-slate-100 focus:border-emerald-400 focus:ring-emerald-400 sm:text-sm"
              placeholder="Strong password"
            />
            <div className="grid grid-cols-2 gap-1 pt-1 text-xs">
              {passedRules.map(([label, passed]) => (
                <span key={label} className={passed ? "text-emerald-300" : "text-slate-500"}>
                  {passed ? "✓" : "•"} {label}
                </span>
              ))}
            </div>
          </div>

          <div className="md:col-span-2 rounded-xl border border-slate-800 bg-slate-950 p-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="h-40 w-40 shrink-0 rounded-xl border border-slate-700 bg-white p-2">
                {challenge?.qrImage ? <img src={challenge.qrImage} alt="Security QR code" className="h-full w-full" /> : null}
              </div>
              <div className="flex-1 space-y-3">
                <div>
                  <div className="text-sm font-semibold text-white">Robot check</div>
                  <p className="text-sm text-slate-400">
                    Read the six-digit code in the QR panel and enter it below.
                  </p>
                </div>
                <div className="flex gap-2">
                  <input
                    value={challengeAnswer}
                    onChange={(e) => setChallengeAnswer(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    inputMode="numeric"
                    placeholder="000000"
                    className="w-40 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-slate-100 focus:border-emerald-400 focus:ring-emerald-400"
                  />
                  <button type="button" onClick={loadChallenge} className="rounded-lg border border-slate-700 px-3 text-slate-300 hover:bg-slate-800" title="Refresh code">
                    <RefreshCcw size={18} />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {error && (
            <div className="md:col-span-2 rounded-lg bg-red-950/50 p-3 text-sm text-red-200 border border-red-900">
              {error}
            </div>
          )}
          {success && (
            <div className="md:col-span-2 rounded-lg bg-emerald-950/50 p-4 text-sm text-emerald-100 border border-emerald-800">
              <div className="flex items-center gap-2 font-semibold"><MailCheck size={16} /> {success}</div>
              {devVerificationUrl && (
                <a href={devVerificationUrl} className="mt-2 block break-all text-emerald-300 underline">
                  Dev verification link: {devVerificationUrl}
                </a>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="md:col-span-2 flex w-full justify-center rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-sm hover:bg-emerald-300 disabled:opacity-50 transition-colors"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>

          <p className="md:col-span-2 text-center text-xs text-slate-500">
            Already have an account?{" "}
            <a
              href="/account/signin"
              className="font-medium text-emerald-300 hover:text-emerald-200"
            >
              Sign in
            </a>
          </p>
        </div>
      </form>
    </div>
  );
}

export default SignupPage;
