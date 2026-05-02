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
    <div className="flex h-screen w-full items-center justify-center bg-slate-50">
      <motion.div
        className="flex flex-col items-center gap-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      >
        <motion.div
          className="relative h-16 w-16 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-xl shadow-blue-500/20"
          initial={{ scale: 0.8, rotate: -10 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{
            duration: 0.8,
            ease: [0.34, 1.56, 0.64, 1],
            delay: 0.1
          }}
        >
          <motion.div
            className="absolute inset-0 rounded-2xl border border-white/20"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
          />
          <motion.div
            animate={{
              boxShadow: ["0px 0px 0px 0px rgba(59,130,246,0)", "0px 0px 0px 15px rgba(59,130,246,0)"]
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "linear"
            }}
            className="absolute inset-0 rounded-2xl"
          />
          <span className="text-2xl font-bold text-white tracking-tighter">P</span>
        </motion.div>

        <div className="flex flex-col items-center gap-2">
          <motion.h1
            className="text-xl font-bold text-slate-900 tracking-tight"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            ProcureNet
          </motion.h1>
          <motion.div
            className="flex items-center gap-2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.5 }}
          >
            <div className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={i}
                  className="w-1.5 h-1.5 rounded-full bg-blue-600"
                  animate={{
                    y: ["0%", "-50%", "0%"],
                    opacity: [1, 0.5, 1]
                  }}
                  transition={{
                    duration: 1,
                    repeat: Infinity,
                    delay: i * 0.15,
                    ease: "easeInOut"
                  }}
                />
              ))}
            </div>
            <span className="text-sm font-medium text-slate-500">Initializing...</span>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}
