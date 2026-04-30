import { useEffect } from "react";
import { useNavigate } from "react-router";
import useUser from "@/utils/useUser";

export default function Home() {
  const { data: user, loading } = useUser();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading) {
      if (user) {
        navigate("/dashboard");
      } else {
        navigate("/account/signin");
      }
    }
  }, [user, loading, navigate]);

  return (
    <div className="flex h-screen w-full items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-4">
        <div className="h-12 w-12 rounded-lg bg-blue-600 pulse-animation"></div>
        <p className="text-slate-500 font-medium">Initializing ProcureNet...</p>
      </div>
      <style jsx global>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: .5; }
        }
        .pulse-animation {
          animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
      `}</style>
    </div>
  );
}
