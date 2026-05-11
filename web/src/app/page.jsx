import { useEffect, useRef } from "react";
import { ArrowRight, BarChart3, CheckCircle2, FileCheck2, Gavel, LockKeyhole, Network, ShieldCheck } from "lucide-react";
import { motion } from "motion/react";
import ThemeToggle from "@/components/shared/ThemeToggle";
import "./home-effects.css";

const staggerContainer = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const fadeUpItem = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } },
};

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

const windStreams = Array.from({ length: 14 }, (_, index) => ({
  id: `wind-${index}`,
  top: 4 + ((index * 7.25) % 84),
  delay: `${-(index * 1.1)}s`,
  duration: `${10 + (index % 5) * 2.2}s`,
  length: `${80 + (index % 6) * 30}px`,
  opacity: (0.16 + (index % 4) * 0.08).toFixed(2),
}));

const atmosphereParticles = Array.from({ length: 24 }, (_, index) => ({
  id: `particle-${index}`,
  left: `${3 + ((index * 11.4) % 94)}%`,
  top: `${6 + ((index * 17.3) % 82)}%`,
  size: `${2 + (index % 4)}px`,
  delay: `${-(index * 0.7)}s`,
  duration: `${3.5 + (index % 5) * 1.1}s`,
  opacity: (0.2 + (index % 4) * 0.15).toFixed(2),
}));

export default function Home() {
  const sceneRef = useRef(null);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return undefined;

    let frameId = 0;

    const setInteractiveVars = (x, y) => {
      const clampedX = Math.min(1, Math.max(0, x));
      const clampedY = Math.min(1, Math.max(0, y));

      scene.style.setProperty("--mx", clampedX.toFixed(4));
      scene.style.setProperty("--my", clampedY.toFixed(4));
      scene.style.setProperty("--shift-x", `${((clampedX - 0.5) * 34).toFixed(2)}px`);
      scene.style.setProperty("--shift-y", `${((clampedY - 0.5) * 26).toFixed(2)}px`);
      scene.style.setProperty("--tilt-x", `${((0.5 - clampedY) * 7.5).toFixed(2)}deg`);
      scene.style.setProperty("--tilt-y", `${((clampedX - 0.5) * 9).toFixed(2)}deg`);
    };

    const handlePointerMove = (event) => {
      const rect = scene.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;

      if (frameId) cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(() => setInteractiveVars(x, y));
    };

    const handlePointerLeave = () => setInteractiveVars(0.5, 0.5);

    handlePointerLeave();
    scene.addEventListener("pointermove", handlePointerMove, { passive: true });
    scene.addEventListener("pointerleave", handlePointerLeave);

    return () => {
      if (frameId) cancelAnimationFrame(frameId);
      scene.removeEventListener("pointermove", handlePointerMove);
      scene.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, []);

  return (
    <main ref={sceneRef} className="pro-home-root min-h-screen bg-slate-50 dark:bg-[#071013] text-slate-900 dark:text-slate-100 transition-colors">
      <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#071013]/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <a href="/" className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 dark:bg-emerald-400 font-black text-white dark:text-slate-950 transition-colors">
              P
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white transition-colors">ProcureNet</span>
          </a>
          <nav className="hidden items-center gap-6 text-sm text-slate-600 dark:text-slate-300 md:flex transition-colors">
            <a href="#platform" className="hover:text-emerald-600 dark:hover:text-white">Platform</a>
            <a href="#security" className="hover:text-emerald-600 dark:hover:text-white">Security</a>
            <a href="#workflow" className="hover:text-emerald-600 dark:hover:text-white">Workflow</a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <motion.a href="/account/signin" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="rounded-lg border border-slate-300 dark:border-white/15 px-3 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors">
              Sign in
            </motion.a>
            <motion.a href="/account/signup" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="hidden rounded-lg bg-emerald-600 dark:bg-emerald-400 px-3 py-2 text-sm font-semibold text-white dark:text-slate-950 hover:bg-emerald-500 dark:hover:bg-emerald-300 sm:inline-flex transition-colors">
              Get verified
            </motion.a>
          </div>
        </div>
      </header>

      <section className="pro-home-hero relative overflow-hidden border-b border-slate-200 dark:border-white/10 transition-colors">
        <div className="pro-home-backdrop" aria-hidden="true">
          <div className="pro-home-glow pro-home-glow--one" />
          <div className="pro-home-glow pro-home-glow--two" />
          <div className="pro-home-glow pro-home-glow--three" />
          <div className="pro-home-grid-lines" />
        </div>

        <div className="pro-home-wind-layer" aria-hidden="true">
          {windStreams.map((stream) => (
            <span
              key={stream.id}
              className="pro-home-wind-stream"
              style={{
                "--wind-top": `${stream.top}%`,
                "--wind-delay": stream.delay,
                "--wind-duration": stream.duration,
                "--wind-length": stream.length,
                "--wind-opacity": stream.opacity,
              }}
            />
          ))}
        </div>

        <div className="pro-home-particles" aria-hidden="true">
          {atmosphereParticles.map((particle) => (
            <span
              key={particle.id}
              className="pro-home-particle"
              style={{
                "--particle-left": particle.left,
                "--particle-top": particle.top,
                "--particle-size": particle.size,
                "--particle-delay": particle.delay,
                "--particle-duration": particle.duration,
                "--particle-opacity": particle.opacity,
              }}
            />
          ))}
        </div>

        <motion.div
          className="relative z-10 mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:py-24"
          initial="hidden"
          animate="show"
          variants={staggerContainer}
        >
          <motion.div className="flex flex-col justify-center" variants={staggerContainer} initial="hidden" animate="show">
            <motion.div variants={fadeUpItem} className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-emerald-200 dark:border-emerald-400/30 bg-emerald-50 dark:bg-emerald-400/10 px-3 py-1 text-sm text-emerald-700 dark:text-emerald-200 transition-colors">
              <LockKeyhole size={15} /> Verified procurement workspace
            </motion.div>
            <motion.h1 variants={fadeUpItem} className="max-w-3xl text-4xl font-black leading-tight tracking-normal sm:text-6xl bg-clip-text text-transparent bg-gradient-to-r from-emerald-600 to-sky-500 dark:from-emerald-400 dark:to-sky-400 pb-2">
              Procurement operations with verification, audit trails and live service APIs.
            </motion.h1>
            <motion.p variants={fadeUpItem} className="mt-6 max-w-2xl text-lg leading-8 text-slate-600 dark:text-slate-300 transition-colors">
              A high-security operating system for tenders, offers, contracts and reports. Built for teams that need trust before access.
            </motion.p>
            <motion.div variants={fadeUpItem} className="mt-8 flex flex-col gap-3 sm:flex-row">
              <motion.a href="/account/signup" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 dark:bg-emerald-400 px-5 py-3 font-bold text-white dark:text-slate-950 hover:bg-emerald-500 dark:hover:bg-emerald-300 transition-colors">
                Create verified account <ArrowRight size={18} />
              </motion.a>
              <motion.a href="/admin" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-white/15 px-5 py-3 font-bold text-slate-700 dark:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors">
                Admin sign in
              </motion.a>
            </motion.div>
          </motion.div>

          <motion.div className="relative" variants={fadeUpItem}>
            <div className="pro-home-dashboard-shell pro-home-tilt rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101a1f] p-3 shadow-xl dark:shadow-2xl transition-colors">
              <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-[#0b1418]/95">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  </div>
                  <div className="text-xs text-slate-400 dark:text-slate-500 transition-colors">secure.procure.net/dashboard</div>
                </div>
                <motion.div className="grid gap-3 p-4 sm:grid-cols-3" variants={staggerContainer} initial="hidden" animate="show">
                  {metrics.slice(0, 3).map(([value, label]) => (
                    <motion.div key={label} variants={fadeUpItem} className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.03] p-4 shadow-sm dark:shadow-none transition-colors">
                      <div className="text-2xl font-black text-slate-900 dark:text-white">{value}</div>
                      <div className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{label}</div>
                    </motion.div>
                  ))}
                </motion.div>
                <div className="grid gap-4 p-4 pt-0 lg:grid-cols-[1fr_.8fr]">
                  <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.03] p-4 shadow-sm dark:shadow-none transition-colors">
                    <div className="mb-4 flex items-center justify-between">
                      <div>
                        <div className="text-sm font-semibold text-slate-900 dark:text-white">Tender pipeline</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 transition-colors">Submission, evaluation, award</div>
                      </div>
                      <BarChart3 size={18} className="text-emerald-600 dark:text-emerald-300" />
                    </div>
                    <div className="space-y-3">
                      {["Cloud Infrastructure Services", "Medical Equipment Supply", "Cybersecurity Audit"].map((item, index) => (
                        <div key={item} className="flex items-center justify-between rounded-lg bg-slate-100/50 dark:bg-slate-950/70 px-3 py-3 transition-colors hover:bg-slate-200/50 dark:hover:bg-slate-900/80">
                          <div className="text-sm text-slate-700 dark:text-slate-200">{item}</div>
                          <span className={index === 0 ? "text-emerald-600 dark:text-emerald-300" : index === 1 ? "text-amber-600 dark:text-amber-200" : "text-sky-600 dark:text-sky-300"}>
                            <CheckCircle2 size={17} />
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.03] p-4 shadow-sm dark:shadow-none transition-colors">
                    <div className="mb-4 text-sm font-semibold text-slate-900 dark:text-white">Verification layer</div>
                    <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
                      <div className="flex items-center gap-2"><MailDot /> Email link required</div>
                      <div className="flex items-center gap-2"><ShieldCheck size={16} className="text-emerald-600 dark:text-emerald-300" /> Strong password policy</div>
                      <div className="flex items-center gap-2"><Network size={16} className="text-amber-600 dark:text-amber-200" /> QR robot check</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </section>

      <motion.section
        id="platform"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6"
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-50px" }}
        variants={staggerContainer}
      >
        <div className="grid gap-4 md:grid-cols-3">
          {audiences.map((item, index) => (
            <motion.article
              key={item.title}
              variants={fadeUpItem}
              className="pro-home-tilt rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101a1f] p-6 shadow-sm dark:shadow-none transition-all duration-300 hover:border-emerald-600/40 dark:hover:border-emerald-300/40 hover:shadow-[0_16px_45px_rgba(5,150,105,0.08)] dark:hover:shadow-[0_16px_45px_rgba(16,185,129,0.16)]"
              whileHover={{ y: -8 }}
            >
              <item.icon className="mb-5 text-emerald-600 dark:text-emerald-300" size={28} />
              <h2 className="text-xl font-bold text-slate-900 dark:text-white transition-colors">{item.title}</h2>
              <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-slate-400 transition-colors">{item.text}</p>
            </motion.article>
          ))}
        </div>
      </motion.section>

      <motion.section
        id="security"
        className="border-y border-slate-200 dark:border-white/10 bg-slate-100/50 dark:bg-[#0b1418] transition-colors"
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-50px" }}
        variants={staggerContainer}
      >
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-16 sm:px-6 lg:grid-cols-4">
          {metrics.map(([value, label], index) => (
            <motion.div key={label} variants={fadeUpItem}>
              <div className="text-3xl font-black text-slate-900 dark:text-white transition-colors">{value}</div>
              <div className="mt-2 text-sm text-slate-600 dark:text-slate-400 transition-colors">{label}</div>
            </motion.div>
          ))}
        </div>
      </motion.section>

      <motion.section
        id="workflow"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6"
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-50px" }}
        variants={staggerContainer}
      >
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101a1f] p-6 sm:p-8 shadow-sm dark:shadow-none transition-colors">
          <motion.div className="max-w-2xl" variants={fadeUpItem}>
            <h2 className="text-3xl font-black text-slate-900 dark:text-white transition-colors">From public plan to signed contract</h2>
            <p className="mt-3 text-slate-600 dark:text-slate-400 transition-colors">
              Every object in the system is connected: plan items become tenders, tenders collect lots and criteria, offers move through evaluation, and contracts carry milestones.
            </p>
          </motion.div>
          <div className="mt-8 grid gap-3 md:grid-cols-4">
            {["Plan", "Tender", "Evaluation", "Contract"].map((step, index) => (
              <motion.div
                key={step}
                variants={fadeUpItem}
                className="pro-home-tilt rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-950/50 p-4 shadow-sm dark:shadow-none transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-600/45 dark:hover:border-emerald-300/45"
              >
                <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 dark:bg-emerald-400 text-sm font-black text-white dark:text-slate-950 transition-colors">
                  {index + 1}
                </div>
                <div className="font-bold text-slate-900 dark:text-white transition-colors">{step}</div>
                <div className="mt-2 text-sm text-slate-500 transition-colors">Controlled transitions, permissions and audit logs.</div>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.section>
    </main>
  );
}

function MailDot() {
  return <span className="h-4 w-4 rounded-sm border border-emerald-600 dark:border-emerald-300 bg-emerald-600/20 dark:bg-emerald-300/20 transition-colors" />;
}
