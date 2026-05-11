import useAuth from "@/utils/useAuth";
import useUser from "@/utils/useUser";

function LogoutPage() {
  const { signOut } = useAuth();
  const { data: user } = useUser();
  const handleSignOut = async () => {
    localStorage.setItem("mock_logged_out", "true");
    await signOut({
      callbackUrl: user?.isAdmin ? "/admin" : "/account/signin",
      redirect: true,
    });
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#F8FAFC] p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-sm border border-slate-200 text-center">
        <h1 className="mb-4 text-2xl font-bold text-slate-900">Sign Out</h1>
        <p className="mb-8 text-slate-600">
          Are you sure you want to sign out of ProcureNet?
        </p>

        <div className="flex flex-col gap-3">
          <button
            onClick={handleSignOut}
            className="w-full rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-red-500 transition-colors"
          >
            Sign Out
          </button>
          <a
            href="/"
            className="w-full rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 border border-slate-300 hover:bg-slate-50 transition-colors text-center"
          >
            Cancel
          </a>
        </div>
      </div>
    </div>
  );
}

export default LogoutPage;
