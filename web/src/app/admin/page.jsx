import { useEffect, useState } from "react";
import useAuth from "@/utils/useAuth";
import useUser from "@/utils/useUser";
import { LockKeyhole, ShieldCheck } from "lucide-react";

function AdminSigninPage() {
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("admin@procurenet.eu");
  const [password, setPassword] = useState("");
  const { signInWithCredentials } = useAuth();
  const { data: user, loading: userLoading } = useUser();

  useEffect(() => {
    if (!userLoading && user?.role === "admin") {
      window.location.href = "/dashboard";
    }
  }, [user, userLoading]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!email || !password) {
      setError("Please fill in all fields");
      setLoading(false);
      return;
    }

    try {
      await signInWithCredentials({
        email,
        password,
        scope: "admin",
        callbackUrl: "/dashboard",
        redirect: true,
      });
    } catch (err) {
      const errorMessages = {
        ADMIN_ACCESS_REQUIRED: "This account does not have administrator access.",
        CredentialsSignin: "Incorrect email or password.",
      };
      setError(errorMessages[err.code] || errorMessages[err.message] || err.message || "Admin sign-in failed.");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-slate-50 dark:bg-zinc-950 p-4 text-zinc-900 dark:text-zinc-100 transition-colors">
      <form
        noValidate
        onSubmit={onSubmit}
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white dark:bg-zinc-900 p-8 shadow-xl dark:shadow-2xl dark:border-amber-500/20 transition-colors"
      >
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-400 dark:text-zinc-950 transition-colors">
            <ShieldCheck size={28} />
          </div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">Admin Console</h1>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            Administrator access is separate from user sign-in.
          </p>
        </div>

        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Admin Email</label>
            <input
              required
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@procurenet.eu"
              className="block w-full rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-zinc-900 focus:border-amber-500 focus:ring-amber-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-amber-400 dark:focus:ring-amber-400 sm:text-sm transition-colors"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Password</label>
            <input
              required
              name="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="block w-full rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-zinc-900 focus:border-amber-500 focus:ring-amber-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-amber-400 dark:focus:ring-amber-400 sm:text-sm transition-colors"
              placeholder="Admin password"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-600 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || userLoading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-amber-600 dark:bg-amber-400 dark:text-zinc-950 dark:hover:bg-amber-300 disabled:opacity-50"
          >
            <LockKeyhole size={16} />
            {loading ? "Signing in..." : "Sign in as admin"}
          </button>

          <div className="flex items-center justify-between text-xs text-zinc-500">
            <a href="/" className="font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white transition-colors">
              Main site
            </a>
            <a href="/account/signin" className="font-medium text-amber-600 hover:text-amber-500 dark:text-amber-300 dark:hover:text-amber-200 transition-colors">
              User sign in
            </a>
          </div>
        </div>
      </form>
    </div>
  );
}

export default AdminSigninPage;
