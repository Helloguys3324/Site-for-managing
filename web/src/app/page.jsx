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

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } },
};

export default function Home() {
  return (
    <main className="min-h-screen bg-[#071013] text-slate-100 overflow-x-hidden">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#071013]/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <motion.a
            href="/"
            className="flex items-center gap-3"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-400 font-black text-slate-950">
              P
            </div>
            <span className="text-lg font-bold tracking-tight">ProcureNet</span>
          </motion.a>
          <motion.nav
            className="hidden items-center gap-6 text-sm text-slate-300 md:flex"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <a href="#platform" className="hover:text-white transition-colors">Platform</a>
            <a href="#security" className="hover:text-white transition-colors">Security</a>
            <a href="#workflow" className="hover:text-white transition-colors">Workflow</a>
          </motion.nav>
          <motion.div
            className="flex items-center gap-2"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            <ThemeToggle />
            <a href="/account/signin" className="rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold text-slate-200 hover:bg-white/10 transition-colors">
              Sign in
            </a>
            <a href="/account/signup" className="hidden rounded-lg bg-emerald-400 px-3 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-300 sm:inline-flex transition-colors">
              Get verified
            </a>
          </motion.div>
        </div>
      </header>

      <section className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-900/20 via-[#071013] to-[#071013]"></div>
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:py-24 relative z-10">
          <motion.div
            className="flex flex-col justify-center"
            initial="hidden"
            animate="visible"
            variants={containerVariants}
          >
            <motion.div variants={itemVariants} className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-sm text-emerald-200">
              <LockKeyhole size={15} /> Verified procurement workspace
            </motion.div>
            <motion.h1 variants={itemVariants} className="max-w-3xl text-4xl font-black leading-tight tracking-normal text-white sm:text-6xl lg:text-[4rem]">
              Procurement operations with verification, audit trails and live service APIs.
            </motion.h1>
            <motion.p variants={itemVariants} className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">
              A darker, sharper operating system for tenders, offers, contracts and reports. Built for teams that need trust before access.
            </motion.p>
            <motion.div variants={itemVariants} className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href="/account/signup" className="group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-lg bg-emerald-400 px-5 py-3 font-bold text-slate-950 transition-all hover:bg-emerald-300">
                <span className="relative z-10 flex items-center gap-2">Create verified account <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" /></span>
                <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out"></div>
              </a>
              <a href="/account/signin" className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 px-5 py-3 font-bold text-white transition-colors hover:bg-white/10">
                Admin sign in
              </a>
            </motion.div>
          </motion.div>

          <motion.div
            className="relative lg:ml-auto"
            initial={{ opacity: 0, scale: 0.9, rotateY: -10 }}
            animate={{ opacity: 1, scale: 1, rotateY: 0 }}
            transition={{ duration: 0.8, ease: "easeOut", delay: 0.2 }}
            style={{ perspective: "1000px" }}
          >
            <div className="rounded-2xl border border-white/10 bg-[#101a1f] p-3 shadow-[0_0_50px_-12px_rgba(52,211,153,0.15)] ring-1 ring-white/5">
              <div className="rounded-xl border border-white/10 bg-[#0b1418] overflow-hidden">
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 bg-[#101a1f]/50">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full bg-red-500/80 shadow-[0_0_10px_rgba(239,68,68,0.5)]" />
                    <span className="h-3 w-3 rounded-full bg-amber-400/80 shadow-[0_0_10px_rgba(251,191,36,0.5)]" />
                    <span className="h-3 w-3 rounded-full bg-emerald-400/80 shadow-[0_0_10px_rgba(52,211,153,0.5)]" />
                  </div>
                  <div className="text-xs font-medium text-slate-400">secure.procure.net/dashboard</div>
                </div>

                <motion.div
                  className="grid gap-3 p-4 sm:grid-cols-3"
                  initial="hidden"
                  animate="visible"
                  variants={containerVariants}
                >
                  {metrics.slice(0, 3).map(([value, label], i) => (
                    <motion.div key={label} variants={itemVariants} className="rounded-xl border border-white/5 bg-white/[0.02] p-4 backdrop-blur-sm transition-colors hover:bg-white/[0.04]">
                      <div className="text-2xl font-black text-white">{value}</div>
                      <div className="mt-1 text-xs leading-5 text-slate-400">{label}</div>
                    </motion.div>
                  ))}
                </motion.div>

                <div className="grid gap-4 p-4 pt-0 lg:grid-cols-[1fr_.8fr]">
                  <motion.div
                    className="rounded-xl border border-white/5 bg-white/[0.02] p-4 backdrop-blur-sm"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.6, delay: 0.5 }}
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <div>
                        <div className="text-sm font-semibold text-white">Tender pipeline</div>
                        <div className="text-xs text-slate-500">Submission, evaluation, award</div>
                      </div>
                      <div className="rounded-lg bg-emerald-400/10 p-2">
                        <BarChart3 size={18} className="text-emerald-400" />
                      </div>
                    </div>
                    <div className="space-y-3">
                      {["Cloud Infrastructure Services", "Medical Equipment Supply", "Cybersecurity Audit"].map((item, index) => (
                        <motion.div
                          key={item}
                          className="flex items-center justify-between rounded-lg bg-black/40 px-3 py-3 border border-white/5"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.6 + (index * 0.1) }}
                        >
                          <div className="text-sm font-medium text-slate-200">{item}</div>
                          <span className={index === 0 ? "text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.4)]" : index === 1 ? "text-amber-300 drop-shadow-[0_0_8px_rgba(252,211,77,0.4)]" : "text-sky-400 drop-shadow-[0_0_8px_rgba(56,189,248,0.4)]"}>
                            <CheckCircle2 size={17} />
                          </span>
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>

                  <motion.div
                    className="rounded-xl border border-white/5 bg-white/[0.02] p-4 backdrop-blur-sm relative overflow-hidden"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.6, delay: 0.7 }}
                  >
                    <div className="absolute top-0 right-0 p-4 opacity-10">
                      <ShieldCheck size={100} />
                    </div>
                    <div className="mb-4 text-sm font-semibold text-white relative z-10">Verification layer</div>
                    <div className="space-y-4 text-sm text-slate-300 relative z-10 mt-6">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800 border border-slate-700">
                          <MailDot />
                        </div>
                        <span className="font-medium">Email link required</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-950 border border-emerald-900/50">
                          <ShieldCheck size={16} className="text-emerald-400" />
                        </div>
                        <span className="font-medium">Strong password policy</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-950 border border-amber-900/50">
                          <Network size={16} className="text-amber-400" />
                        </div>
                        <span className="font-medium">QR robot check</span>
                      </div>
                    </div>
                  </motion.div>
                </div>
              </div>
            </div>

            {/* Decorative background elements */}
            <div className="absolute -inset-4 z-[-1] rounded-[2rem] bg-gradient-to-tr from-emerald-500/10 to-transparent blur-2xl"></div>
          </motion.div>
        </div>
      </section>

      <section id="platform" className="mx-auto max-w-7xl px-4 py-24 sm:px-6 relative">
        <div className="mb-16 max-w-3xl">
          <h2 className="text-sm font-bold tracking-widest text-emerald-400 uppercase">Platform</h2>
          <h3 className="mt-2 text-3xl font-black text-white sm:text-4xl">Built for all stakeholders</h3>
        </div>

        <motion.div
          className="grid gap-6 md:grid-cols-3"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={containerVariants}
        >
          {audiences.map((item, i) => (
            <motion.article
              key={item.title}
              variants={itemVariants}
              className="group rounded-2xl border border-white/5 bg-[#101a1f]/80 p-8 transition-all hover:bg-[#152329] hover:border-white/10 hover:shadow-2xl hover:shadow-emerald-900/10"
            >
              <div className="mb-6 inline-flex rounded-xl bg-slate-900 p-3 ring-1 ring-white/10 group-hover:bg-emerald-950 group-hover:ring-emerald-500/30 transition-colors">
                <item.icon className="text-emerald-400" size={28} />
              </div>
              <h2 className="text-xl font-bold text-white">{item.title}</h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-400">{item.text}</p>
            </motion.article>
          ))}
        </motion.div>
      </section>

      <section id="security" className="relative border-y border-white/5 bg-[#0b1418] overflow-hidden">
        {/* Abstract background lines */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: "url('data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'1\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')" }}></div>

        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-20 sm:px-6 lg:grid-cols-4 relative z-10">
          {metrics.map(([value, label], i) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
              className="border-l border-white/10 pl-6"
            >
              <div className="text-4xl font-black text-white tracking-tight">{value}</div>
              <div className="mt-3 text-sm font-medium text-slate-400">{label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      <section id="workflow" className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <motion.div
          className="rounded-[2.5rem] border border-white/5 bg-gradient-to-b from-[#101a1f] to-[#0a1114] p-8 sm:p-12 relative overflow-hidden"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          {/* Decorative blur */}
          <div className="absolute top-0 right-0 -mr-20 -mt-20 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none"></div>

          <div className="max-w-2xl relative z-10">
            <h2 className="text-3xl font-black text-white sm:text-5xl tracking-tight leading-tight">From public plan to signed contract</h2>
            <p className="mt-6 text-lg text-slate-400 leading-relaxed">
              Every object in the system is connected: plan items become tenders, tenders collect lots and criteria, offers move through evaluation, and contracts carry milestones.
            </p>
          </div>

          <div className="mt-12 grid gap-4 md:grid-cols-4 relative z-10">
            {["Plan", "Tender", "Evaluation", "Contract"].map((step, index) => (
              <motion.div
                key={step}
                className="group rounded-2xl border border-white/5 bg-black/40 p-6 backdrop-blur-md transition-colors hover:bg-slate-900/80 hover:border-white/10"
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1, duration: 0.5 }}
              >
                <div className="mb-6 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400 text-base font-black text-slate-950 shadow-[0_0_15px_rgba(52,211,153,0.4)]">
                  {index + 1}
                </div>
                <div className="text-lg font-bold text-white group-hover:text-emerald-300 transition-colors">{step}</div>
                <div className="mt-3 text-sm leading-relaxed text-slate-500">Controlled transitions, permissions and audit logs.</div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      <footer className="border-t border-white/5 bg-[#050b0d] py-12 text-center text-sm text-slate-500">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col md:flex-row items-center justify-between">
          <div className="flex items-center gap-2 mb-4 md:mb-0">
            <div className="flex h-6 w-6 items-center justify-center rounded bg-slate-800 font-bold text-slate-300 text-xs">P</div>
            <span>© {new Date().getFullYear()} ProcureNet. All rights reserved.</span>
          </div>
          <div className="flex gap-6">
            <a href="#" className="hover:text-slate-300 transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-slate-300 transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-slate-300 transition-colors">System Status</a>
          </div>
        </div>
      </footer>
    </main>
  );
}

function MailDot() {
  return <span className="h-4 w-4 rounded-sm border border-emerald-400 bg-emerald-400/20 shadow-[0_0_8px_rgba(52,211,153,0.3)]" />;
}
