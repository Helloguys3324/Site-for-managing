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
    <div className="flex h-screen w-full items-center justify-center bg-slate-50 relative overflow-hidden">
      {/* Background gradient blur */}
      <div className="absolute inset-0 z-0 flex items-center justify-center opacity-40">
        <div className="w-96 h-96 bg-blue-400 rounded-full blur-[100px] opacity-20"></div>
        <div className="w-96 h-96 bg-indigo-400 rounded-full blur-[100px] opacity-20 -ml-20"></div>
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col items-center gap-6 z-10 p-8 rounded-2xl bg-white/50 backdrop-blur-sm border border-white/20 shadow-xl"
      >
        <motion.div
          className="relative h-16 w-16"
        >
          <motion.div
            className="absolute inset-0 rounded-2xl bg-blue-600 shadow-[0_0_40px_rgba(37,99,235,0.4)]"
            animate={{
              scale: [1, 1.15, 1],
              opacity: [1, 0.8, 1],
              rotate: [0, 90, 180, 270, 360]
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: "easeInOut",
              times: [0, 0.5, 1]
            }}
          />
          <motion.div
            className="absolute inset-0 rounded-2xl bg-indigo-500 mix-blend-overlay"
            animate={{
              scale: [1.15, 1, 1.15],
              opacity: [0.5, 1, 0.5],
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: "easeInOut",
              times: [0, 0.5, 1]
            }}
          />
          <div className="absolute inset-0 flex items-center justify-center text-white font-bold text-2xl z-10">
            P
          </div>
        </motion.div>

        <div className="flex flex-col items-center gap-2">
          <motion.h1
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.5 }}
            className="text-xl font-bold text-slate-800 tracking-tight"
          >
            ProcureNet
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.5 }}
            className="text-slate-500 font-medium text-sm flex items-center gap-1.5"
          >
            Initializing environment
            <motion.span
              animate={{ opacity: [0, 1, 0] }}
              transition={{ duration: 1.5, repeat: Infinity, times: [0, 0.5, 1] }}
            >...</motion.span>
          </motion.p>
        </div>
      </motion.div>
    </div>
  );
}
