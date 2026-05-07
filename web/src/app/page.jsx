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

const FADE_UP_ANIMATION_VARIANTS = {
  hidden: { opacity: 0, y: 30 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 100, damping: 15 } },
};

const STAGGER_CONTAINER = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15,
    },
  },
};

export default function Home() {
  return (
    <main className="min-h-screen bg-[#071013] text-slate-100">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#071013]/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <a href="/" className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-400 font-black text-slate-950">
              P
            </div>
            <span className="text-lg font-bold tracking-tight">ProcureNet</span>
          </a>
          <nav className="hidden items-center gap-6 text-sm text-slate-300 md:flex">
            <a href="#platform" className="hover:text-white">Platform</a>
            <a href="#security" className="hover:text-white">Security</a>
            <a href="#workflow" className="hover:text-white">Workflow</a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <a href="/account/signin" className="rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold text-slate-200 hover:bg-white/10">
              Sign in
            </a>
            <a href="/account/signup" className="hidden rounded-lg bg-emerald-400 px-3 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-300 sm:inline-flex">
              Get verified
            </a>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden border-b border-white/10">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:py-24">
          <motion.div
            className="flex flex-col justify-center"
            variants={STAGGER_CONTAINER}
            initial="hidden"
            animate="show"
          >
            <motion.div variants={FADE_UP_ANIMATION_VARIANTS} className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-sm text-emerald-200">
              <LockKeyhole size={15} /> Verified procurement workspace
            </motion.div>
            <motion.h1 variants={FADE_UP_ANIMATION_VARIANTS} className="max-w-3xl text-4xl font-black leading-tight tracking-normal text-white sm:text-6xl">
              Procurement operations with verification, audit trails and live service APIs.
            </motion.h1>
            <motion.p variants={FADE_UP_ANIMATION_VARIANTS} className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">
              A darker, sharper operating system for tenders, offers, contracts and reports. Built for teams that need trust before access.
            </motion.p>
            <motion.div variants={FADE_UP_ANIMATION_VARIANTS} className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href="/account/signup" className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-400 px-5 py-3 font-bold text-slate-950 hover:bg-emerald-300">
                Create verified account <ArrowRight size={18} />
              </a>
              <a href="/account/signin" className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 px-5 py-3 font-bold text-white hover:bg-white/10">
                Admin sign in
              </a>
            </motion.div>
          </motion.div>

          <motion.div
            className="relative"
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.7, type: "spring", delay: 0.2 }}
          >
            <div className="rounded-2xl border border-white/10 bg-[#101a1f] p-3 shadow-2xl">
              <div className="rounded-xl border border-white/10 bg-[#0b1418]">
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  </div>
                  <div className="text-xs text-slate-500">secure.procure.net/dashboard</div>
                </div>
                <div className="grid gap-3 p-4 sm:grid-cols-3">
                  {metrics.slice(0, 3).map(([value, label]) => (
                    <div key={label} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                      <div className="text-2xl font-black text-white">{value}</div>
                      <div className="mt-1 text-xs leading-5 text-slate-400">{label}</div>
                    </div>
                  ))}
                </div>
                <div className="grid gap-4 p-4 pt-0 lg:grid-cols-[1fr_.8fr]">
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                    <div className="mb-4 flex items-center justify-between">
                      <div>
                        <div className="text-sm font-semibold text-white">Tender pipeline</div>
                        <div className="text-xs text-slate-500">Submission, evaluation, award</div>
                      </div>
                      <BarChart3 size={18} className="text-emerald-300" />
                    </div>
                    <div className="space-y-3">
                      {["Cloud Infrastructure Services", "Medical Equipment Supply", "Cybersecurity Audit"].map((item, index) => (
                        <div key={item} className="flex items-center justify-between rounded-lg bg-slate-950/70 px-3 py-3">
                          <div className="text-sm text-slate-200">{item}</div>
                          <span className={index === 0 ? "text-emerald-300" : index === 1 ? "text-amber-200" : "text-sky-300"}>
                            <CheckCircle2 size={17} />
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                    <div className="mb-4 text-sm font-semibold text-white">Verification layer</div>
                    <div className="space-y-3 text-sm text-slate-300">
                      <div className="flex items-center gap-2"><MailDot /> Email link required</div>
                      <div className="flex items-center gap-2"><ShieldCheck size={16} className="text-emerald-300" /> Strong password policy</div>
                      <div className="flex items-center gap-2"><Network size={16} className="text-amber-200" /> QR robot check</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <section id="platform" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <motion.div
          className="grid gap-4 md:grid-cols-3"
          variants={STAGGER_CONTAINER}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-100px" }}
        >
          {audiences.map((item) => (
            <motion.article
              key={item.title}
              variants={FADE_UP_ANIMATION_VARIANTS}
              whileHover={{ y: -5, boxShadow: "0 10px 30px -15px rgba(52, 211, 153, 0.2)" }}
              className="rounded-2xl border border-white/10 bg-[#101a1f] p-6 transition-colors hover:border-emerald-500/30"
            >
              <item.icon className="mb-5 text-emerald-300" size={28} />
              <h2 className="text-xl font-bold text-white">{item.title}</h2>
              <p className="mt-3 text-sm leading-6 text-slate-400">{item.text}</p>
            </motion.article>
          ))}
        </motion.div>
      </section>

      <section id="security" className="border-y border-white/10 bg-[#0b1418]">
        <motion.div
          className="mx-auto grid max-w-7xl gap-8 px-4 py-16 sm:px-6 lg:grid-cols-4"
          variants={STAGGER_CONTAINER}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
        >
          {metrics.map(([value, label]) => (
            <motion.div key={label} variants={FADE_UP_ANIMATION_VARIANTS}>
              <div className="text-3xl font-black text-white">{value}</div>
              <div className="mt-2 text-sm text-slate-400">{label}</div>
            </motion.div>
          ))}
        </motion.div>
      </section>

      <section id="workflow" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-white/10 bg-[#101a1f] p-6 sm:p-8">
          <motion.div
            className="max-w-2xl"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl font-black text-white">From public plan to signed contract</h2>
            <p className="mt-3 text-slate-400">
              Every object in the system is connected: plan items become tenders, tenders collect lots and criteria, offers move through evaluation, and contracts carry milestones.
            </p>
          </motion.div>
          <motion.div
            className="mt-8 grid gap-3 md:grid-cols-4"
            variants={STAGGER_CONTAINER}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true }}
          >
            {["Plan", "Tender", "Evaluation", "Contract"].map((step, index) => (
              <motion.div
                key={step}
                variants={FADE_UP_ANIMATION_VARIANTS}
                whileHover={{ scale: 1.02 }}
                className="rounded-xl border border-white/10 bg-slate-950/50 p-4 transition-colors hover:border-emerald-500/30 hover:bg-slate-950"
              >
                <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-400 text-sm font-black text-slate-950">
                  {index + 1}
                </div>
                <div className="font-bold text-white">{step}</div>
                <div className="mt-2 text-sm text-slate-500">Controlled transitions, permissions and audit logs.</div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>
    </main>
  );
}

function MailDot() {
  return <span className="h-4 w-4 rounded-sm border border-emerald-300 bg-emerald-300/20" />;
}
