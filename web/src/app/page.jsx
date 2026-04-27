import { useEffect } from "react";
import useUser from "@/utils/useUser";
import { motion } from "motion/react";

export default function Home() {
  const { data: user, loading } = useUser();

  useEffect(() => {
    if (!loading) {
      if (user) {
        window.location.href = "/dashboard";
      } else {
        window.location.href = "/account/signin";
      }
    }
  }, [user, loading]);

  return (
    <div className="flex h-screen w-full items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-4">
        <motion.div
          className="h-12 w-12 rounded-lg bg-blue-600"
          animate={{ scale: [1, 1.1, 1], opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        ></motion.div>
        <p className="text-slate-500 font-medium">Initializing ProcureNet...</p>
      </div>
    </div>
  );
}
