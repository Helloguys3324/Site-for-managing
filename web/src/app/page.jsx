import { useEffect } from "react";
import { motion } from "motion/react";
import useUser from "@/utils/useUser";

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
    <div className="flex h-screen w-full items-center justify-center bg-slate-50 overflow-hidden">
      <motion.div
        className="flex flex-col items-center gap-6"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 1.1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="relative flex items-center justify-center">
          <motion.div
            className="absolute h-16 w-16 rounded-xl bg-blue-500/20"
            animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0, 0.5] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="h-12 w-12 rounded-xl bg-blue-600 shadow-xl shadow-blue-600/30 flex items-center justify-center z-10"
            animate={{
              rotate: [0, 90, 90, 180, 180],
              borderRadius: ["20%", "20%", "50%", "50%", "20%"]
            }}
            transition={{
              duration: 2.5,
              repeat: Infinity,
              ease: "easeInOut",
              times: [0, 0.2, 0.5, 0.7, 1]
            }}
          >
            <motion.div
              className="h-3 w-3 bg-white rounded-full"
              animate={{ scale: [1, 0.5, 1] }}
              transition={{ duration: 1.25, repeat: Infinity, ease: "easeInOut" }}
            />
          </motion.div>
        </div>

        <div className="flex flex-col items-center gap-2">
          <motion.h1
            className="text-xl font-bold text-slate-900 tracking-tight"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.5 }}
          >
            ProcureNet
          </motion.h1>
          <motion.p
            className="text-slate-500 text-sm font-medium"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.5 }}
          >
            Initializing workspace...
          </motion.p>
        </div>
      </motion.div>
    </div>
  );
}
