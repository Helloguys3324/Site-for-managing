"use client";

import { ArrowRight, BarChart3, CheckCircle2, FileCheck2, Gavel, LockKeyhole, Network, ShieldCheck } from "lucide-react";
import ThemeToggle from "@/components/shared/ThemeToggle";
import { motion } from "motion/react";

const metrics = [
  ["12", "active procurement workflows"],
  ["EUR 12.8M", "tracked open tender value"],
  ["16", "API smoke checks"],
  ["24h", "verification link lifetime"],
];

const audiences = [
  {
    title: "Public authorities",
    text: "Plan annual procurement, publish tenders, evaluate offers and generate audit-ready evidence.",
    icon: FileCheck2,
  },
  {
    title: "Suppliers",
    text: "Discover open tenders, submit structured offers and track contract milestones in one secure portal.",
    icon: Gavel,
  },
  {
    title: "Auditors",
    text: "Review immutable activity logs, status changes and evaluation trails without chasing spreadsheets.",
    icon: ShieldCheck,
  },
];

const fadeIn = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.2
    }
  }
};

export default function Home() {
  return (
    <main className="min-h-screen bg-[#071013] text-slate-100 overflow-hidden">
      {/* Background Orbs */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.3, 0.5, 0.3],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute -top-[20%] -left-[10%] h-[500px] w-[500px] rounded-full bg-emerald-500/10 blur-[120px]"
        />
        <motion.div
          animate={{
            scale: [1, 1.5, 1],
            opacity: [0.2, 0.4, 0.2],
          }}
          transition={{
            duration: 10,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 1,
          }}
          className="absolute top-[40%] -right-[10%] h-[600px] w-[600px] rounded-full bg-sky-500/10 blur-[150px]"
        />
      </div>

      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#071013]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <motion.a
            href="/"
            className="flex items-center gap-3"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-400 font-black text-slate-950 shadow-[0_0_15px_rgba(52,211,153,0.5)]">
              P
            </div>
            <span className="text-lg font-bold tracking-tight">ProcureNet</span>
          </motion.a>
          <nav className="hidden items-center gap-6 text-sm text-slate-300 md:flex">
            <motion.a whileHover={{ y: -2, color: "#fff" }} href="#platform" className="transition-colors">Platform</motion.a>
            <motion.a whileHover={{ y: -2, color: "#fff" }} href="#security" className="transition-colors">Security</motion.a>
            <motion.a whileHover={{ y: -2, color: "#fff" }} href="#workflow" className="transition-colors">Workflow</motion.a>
          </nav>
          <motion.div
            className="flex items-center gap-2"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            <ThemeToggle />
            <a href="/account/signin" className="rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold text-slate-200 transition-all hover:bg-white/10 hover:border-white/30">
              Sign in
            </a>
            <a href="/account/signup" className="hidden rounded-lg bg-emerald-400 px-3 py-2 text-sm font-semibold text-slate-950 transition-all hover:bg-emerald-300 hover:shadow-[0_0_20px_rgba(52,211,153,0.4)] sm:inline-flex">
              Get verified
            </a>
          </motion.div>
        </div>
      </header>

      <section className="relative z-10 border-b border-white/10 pt-16 pb-24 lg:pt-24 lg:pb-32">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.95fr_1.05fr]">
          <motion.div
            className="flex flex-col justify-center"
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
          >
            <motion.div variants={fadeIn} className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-sm text-emerald-200 shadow-[0_0_15px_rgba(52,211,153,0.15)] backdrop-blur-sm">
              <LockKeyhole size={15} /> Verified procurement workspace
            </motion.div>
            <motion.h1 variants={fadeIn} className="max-w-3xl text-4xl font-black leading-tight tracking-normal text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-200 to-slate-400 sm:text-6xl">
              Procurement operations with verification, audit trails and live service APIs.
            </motion.h1>
            <motion.p variants={fadeIn} className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">
              A darker, sharper operating system for tenders, offers, contracts and reports. Built for teams that need trust before access.
            </motion.p>
            <motion.div variants={fadeIn} className="mt-8 flex flex-col gap-3 sm:flex-row">
              <motion.a
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                href="/account/signup"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-400 px-5 py-3 font-bold text-slate-950 transition-all hover:bg-emerald-300 hover:shadow-[0_0_25px_rgba(52,211,153,0.4)]"
              >
                Create verified account <ArrowRight size={18} />
              </motion.a>
              <motion.a
                whileHover={{ scale: 1.05, backgroundColor: "rgba(255,255,255,0.1)" }}
                whileTap={{ scale: 0.95 }}
                href="/account/signin"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 px-5 py-3 font-bold text-white transition-all hover:border-white/30 backdrop-blur-sm"
              >
                Admin sign in
              </motion.a>
            </motion.div>
          </motion.div>

          <motion.div
            className="relative"
            initial={{ opacity: 0, scale: 0.95, rotateX: 10 }}
            animate={{ opacity: 1, scale: 1, rotateX: 0 }}
            transition={{ duration: 0.8, delay: 0.2, type: "spring", stiffness: 100 }}
            style={{ perspective: 1000 }}
          >
            <div className="absolute -inset-1 rounded-2xl bg-gradient-to-b from-emerald-500/20 to-transparent blur-xl opacity-50" />
            <motion.div
              className="relative rounded-2xl border border-white/10 bg-[#101a1f]/80 p-3 shadow-2xl backdrop-blur-md"
              whileHover={{ y: -5, boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 0 30px rgba(52, 211, 153, 0.1)" }}
              transition={{ duration: 0.4 }}
            >
              <div className="rounded-xl border border-white/10 bg-[#0b1418]">
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-red-400 shadow-[0_0_5px_rgba(248,113,113,0.6)]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-300 shadow-[0_0_5px_rgba(252,211,77,0.6)]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_5px_rgba(52,211,153,0.6)]" />
                  </div>
                  <div className="text-xs text-slate-500 font-mono">secure.procure.net/dashboard</div>
                </div>
                <div className="grid gap-3 p-4 sm:grid-cols-3">
                  {metrics.slice(0, 3).map(([value, label], i) => (
                    <motion.div
                      key={label}
                      className="rounded-xl border border-white/10 bg-white/[0.02] p-4 transition-colors hover:bg-white/[0.05]"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.5 + (i * 0.1) }}
                    >
                      <div className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400">{value}</div>
                      <div className="mt-1 text-xs leading-5 text-slate-400">{label}</div>
                    </motion.div>
                  ))}
                </div>
                <div className="grid gap-4 p-4 pt-0 lg:grid-cols-[1fr_.8fr]">
                  <motion.div
                    className="rounded-xl border border-white/10 bg-white/[0.02] p-4"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.8 }}
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <div>
                        <div className="text-sm font-semibold text-white">Tender pipeline</div>
                        <div className="text-xs text-slate-500">Submission, evaluation, award</div>
                      </div>
                      <BarChart3 size={18} className="text-emerald-300" />
                    </div>
                    <div className="space-y-3">
                      {["Cloud Infrastructure Services", "Medical Equipment Supply", "Cybersecurity Audit"].map((item, index) => (
                        <div key={item} className="flex items-center justify-between rounded-lg bg-slate-950/70 px-3 py-3 border border-white/5 transition-colors hover:border-white/10">
                          <div className="text-sm text-slate-200">{item}</div>
                          <motion.span
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ delay: 1 + (index * 0.2), type: "spring" }}
                            className={index === 0 ? "text-emerald-300" : index === 1 ? "text-amber-200" : "text-sky-300"}
                          >
                            <CheckCircle2 size={17} />
                          </motion.span>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                  <motion.div
                    className="rounded-xl border border-white/10 bg-white/[0.02] p-4"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.9 }}
                  >
                    <div className="mb-4 text-sm font-semibold text-white">Verification layer</div>
                    <div className="space-y-3 text-sm text-slate-300">
                      <div className="flex items-center gap-2"><MailDot /> Email link required</div>
                      <div className="flex items-center gap-2"><ShieldCheck size={16} className="text-emerald-300" /> Strong password policy</div>
                      <div className="flex items-center gap-2"><Network size={16} className="text-amber-200" /> QR robot check</div>
                    </div>
                  </motion.div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      <section id="platform" className="relative z-10 mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <motion.div
          className="mb-16 text-center max-w-2xl mx-auto"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={fadeIn}
        >
          <h2 className="text-3xl font-black text-white sm:text-4xl">Built for all stakeholders</h2>
          <p className="mt-4 text-lg text-slate-400">A unified platform that connects authorities, suppliers, and auditors with real-time verifiable data.</p>
        </motion.div>

        <motion.div
          className="grid gap-6 md:grid-cols-3"
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
        >
          {audiences.map((item, i) => (
            <motion.article
              key={item.title}
              variants={fadeIn}
              whileHover={{
                y: -10,
                backgroundColor: "rgba(16, 26, 31, 1)",
                borderColor: "rgba(52, 211, 153, 0.3)",
                boxShadow: "0 20px 40px -15px rgba(0,0,0,0.5)"
              }}
              className="group relative rounded-2xl border border-white/10 bg-[#101a1f]/60 p-8 backdrop-blur-sm transition-all duration-300"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100 rounded-2xl" />
              <div className="relative z-10">
                <div className="mb-6 inline-flex rounded-xl bg-white/5 p-3 ring-1 ring-white/10 transition-transform duration-300 group-hover:scale-110 group-hover:ring-emerald-400/50">
                  <item.icon className="text-emerald-400" size={28} />
                </div>
                <h2 className="text-xl font-bold text-white mb-3">{item.title}</h2>
                <p className="text-sm leading-relaxed text-slate-400">{item.text}</p>
              </div>
            </motion.article>
          ))}
        </motion.div>
      </section>

      <section id="security" className="relative z-10 border-y border-white/10 bg-[#0b1418]/80 backdrop-blur-md">
        <motion.div
          className="mx-auto grid max-w-7xl gap-8 px-4 py-20 sm:px-6 lg:grid-cols-4"
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          {metrics.map(([value, label], i) => (
            <motion.div
              key={label}
              variants={fadeIn}
              className="text-center lg:text-left"
            >
              <div className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-br from-white to-slate-400 lg:text-5xl">{value}</div>
              <div className="mt-3 text-sm font-medium text-slate-400 uppercase tracking-wide">{label}</div>
            </motion.div>
          ))}
        </motion.div>
      </section>

      <section id="workflow" className="relative z-10 mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <motion.div
          className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#101a1f] p-8 sm:p-12 shadow-2xl"
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
        >
          {/* Subtle background glow for workflow card */}
          <div className="absolute -top-40 -right-40 h-80 w-80 rounded-full bg-emerald-500/10 blur-[100px]" />

          <div className="relative z-10 max-w-2xl">
            <h2 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-300 sm:text-4xl">From public plan to signed contract</h2>
            <p className="mt-4 text-lg text-slate-400 leading-relaxed">
              Every object in the system is connected: plan items become tenders, tenders collect lots and criteria, offers move through evaluation, and contracts carry milestones.
            </p>
          </div>

          <motion.div
            className="relative z-10 mt-12 grid gap-4 md:grid-cols-4"
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            {/* Connecting line for desktop */}
            <div className="absolute top-1/2 left-0 h-0.5 w-full -translate-y-1/2 bg-white/5 hidden md:block" />

            {["Plan", "Tender", "Evaluation", "Contract"].map((step, index) => (
              <motion.div
                key={step}
                variants={{
                  hidden: { opacity: 0, x: -20 },
                  visible: { opacity: 1, x: 0, transition: { duration: 0.5 } }
                }}
                className="group relative rounded-2xl border border-white/10 bg-slate-950/80 p-6 backdrop-blur-md transition-all hover:bg-slate-900 hover:border-white/20 hover:-translate-y-2"
              >
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400 text-base font-black text-slate-950 shadow-[0_0_15px_rgba(52,211,153,0.3)] transition-transform group-hover:scale-110">
                  {index + 1}
                </div>
                <div className="text-lg font-bold text-white mb-2">{step}</div>
                <div className="text-sm text-slate-400 leading-relaxed">Controlled transitions, permissions and audit logs.</div>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>
      </section>
    </main>
  );
}

function MailDot() {
  return (
    <motion.span
      animate={{
        boxShadow: ["0 0 0px rgba(52,211,153,0)", "0 0 10px rgba(52,211,153,0.5)", "0 0 0px rgba(52,211,153,0)"]
      }}
      transition={{ duration: 2, repeat: Infinity }}
      className="relative flex h-4 w-4 items-center justify-center rounded-sm border border-emerald-400/50 bg-emerald-400/20"
    >
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
    </motion.span>
  );
}
