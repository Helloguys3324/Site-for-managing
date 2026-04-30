"use client";
import { useEffect } from "react";
import useUser from "@/utils/useUser";
import { motion } from "motion/react";

export default function Home() {
  const { data: user, loading } = useUser();

  useEffect(() => {
    if (!loading) {
      const timer = setTimeout(() => {
        if (user) {
          window.location.href = "/dashboard";
        } else {
          window.location.href = "/account/signin";
        }
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [user, loading]);

  return (
    <div className="flex h-screen w-full items-center justify-center bg-[#F8FAFC] overflow-hidden relative">
      <motion.div
        className="absolute w-[500px] h-[500px] rounded-full bg-blue-500/10 blur-[100px]"
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.3, 0.6, 0.3],
        }}
        transition={{
          duration: 4,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      <div className="flex flex-col items-center gap-8 z-10">
        <motion.div
          initial={{ scale: 0.8, opacity: 0, rotate: -10 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{
            type: "spring",
            stiffness: 200,
            damping: 20,
            mass: 1,
          }}
          className="relative"
        >
          {[...Array(3)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute inset-0 rounded-2xl border border-blue-500"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{
                opacity: [0, 0.5, 0],
                scale: [0.8, 1.5 + (i * 0.5)],
              }}
              transition={{
                duration: 2.5,
                repeat: Infinity,
                delay: i * 0.4,
                ease: "easeOut",
              }}
            />
          ))}

          <div className="relative h-16 w-16 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center shadow-[0_0_40px_rgba(37,99,235,0.4)] overflow-hidden">
            <motion.div
              className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/30 to-transparent skew-x-[-20deg]"
              animate={{ x: ['-200%', '200%'] }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut",
                repeatDelay: 1,
              }}
            />
            <svg
              className="h-8 w-8 text-white relative z-10"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
              />
            </svg>
          </div>
        </motion.div>

        <div className="flex flex-col items-center gap-2">
          <motion.div
             initial={{ opacity: 0, y: 10 }}
             animate={{ opacity: 1, y: 0 }}
             transition={{ delay: 0.2, duration: 0.5, ease: "easeOut" }}
             className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-600 tracking-tight"
          >
            ProcureNet
          </motion.div>

          <div className="flex items-center gap-3">
            <motion.div
              className="flex gap-1.5"
              initial="hidden"
              animate="visible"
              variants={{
                hidden: { opacity: 0 },
                visible: {
                  opacity: 1,
                  transition: {
                    staggerChildren: 0.15,
                  }
                }
              }}
            >
              {[...Array(3)].map((_, i) => (
                <motion.div
                  key={i}
                  variants={{
                    hidden: { opacity: 0, y: 5 },
                    visible: {
                      opacity: [0.3, 1, 0.3],
                      y: [0, -3, 0],
                      transition: {
                        duration: 1.2,
                        repeat: Infinity,
                        ease: "easeInOut",
                        delay: i * 0.2
                      }
                    }
                  }}
                  className="w-1.5 h-1.5 rounded-full bg-blue-600"
                />
              ))}
            </motion.div>
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="text-sm font-medium text-slate-500 uppercase tracking-widest"
            >
              Initializing
            </motion.span>
          </div>
        </div>
      </div>
    </div>
  );
}
