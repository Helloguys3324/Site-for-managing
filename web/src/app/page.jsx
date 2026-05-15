import { useRef } from "react";
import { ArrowRight, BarChart3, CheckCircle2, FileCheck2, Gavel, LockKeyhole, Network, ShieldCheck } from "lucide-react";
import { motion, useScroll, useTransform, useSpring, useMotionValue } from "motion/react";
import ThemeToggle from "@/components/shared/ThemeToggle";
import "./home-effects.css";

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
  delay: -(index * 1.1),
  duration: 10 + (index % 5) * 2.2,
  length: `${80 + (index % 6) * 30}px`,
  opacity: Number((0.16 + (index % 4) * 0.08).toFixed(2)),
}));

const atmosphereParticles = Array.from({ length: 24 }, (_, index) => ({
  id: `particle-${index}`,
  left: `${3 + ((index * 11.4) % 94)}%`,
  top: `${6 + ((index * 17.3) % 82)}%`,
  size: `${2 + (index % 4)}px`,
  delay: -(index * 0.7),
  duration: 3.5 + (index % 5) * 1.1,
  opacity: Number((0.2 + (index % 4) * 0.15).toFixed(2)),
}));

export default function Home() {
  const containerRef = useRef(null);

  // Parallax and smooth scroll effects
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });

  const yBackground = useTransform(scrollYProgress, [0, 1], ["0%", "50%"]);
  const opacityHero = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  // Pointer tracking for 3D tilt effect on the dashboard shell
  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);

  const springConfig = { damping: 20, stiffness: 100, mass: 0.5 };
  const tiltX = useSpring(useTransform(mouseY, [0, 1], [7.5, -7.5]), springConfig);
  const tiltY = useSpring(useTransform(mouseX, [0, 1], [-9, 9]), springConfig);

  // Background shifts
  const shiftX = useSpring(useTransform(mouseX, [0, 1], [-17, 17]), springConfig);
  const shiftY = useSpring(useTransform(mouseY, [0, 1], [-13, 13]), springConfig);

  const handlePointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    mouseX.set(x);
    mouseY.set(y);
  };

  const handlePointerLeave = () => {
    mouseX.set(0.5);
    mouseY.set(0.5);
  };

  const staggerContainer = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const fadeInUp = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 100, damping: 15 } },
  };

  return (
    <main
      ref={containerRef}
      className="min-h-screen bg-slate-50 dark:bg-[#071013] text-slate-900 dark:text-slate-100 transition-colors"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#071013]/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <a href="/" className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 dark:bg-emerald-400 font-black text-white dark:text-slate-950 transition-colors">
              S
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white transition-colors">SafeTender</span>
          </a>
          <nav className="hidden items-center gap-6 text-sm text-slate-600 dark:text-slate-300 md:flex transition-colors">
            <a href="#platform" className="hover:text-emerald-600 dark:hover:text-white">Platform</a>
            <a href="#security" className="hover:text-emerald-600 dark:hover:text-white">Security</a>
            <a href="#workflow" className="hover:text-emerald-600 dark:hover:text-white">Workflow</a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <a href="/account/signin" className="rounded-lg border border-slate-300 dark:border-white/15 px-3 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors">
              Sign in
            </a>
            <a href="/account/signup" className="hidden rounded-lg bg-emerald-600 dark:bg-emerald-400 px-3 py-2 text-sm font-semibold text-white dark:text-slate-950 hover:bg-emerald-500 dark:hover:bg-emerald-300 sm:inline-flex transition-colors">
              Get verified
            </a>
          </div>
        </div>
      </header>

      <motion.section
        className="relative overflow-hidden border-b border-slate-200 dark:border-white/10 transition-colors isolation-isolate"
        style={{ opacity: opacityHero }}
      >
        <motion.div className="absolute inset-[-10%] z-0 pointer-events-none" style={{ y: yBackground }} aria-hidden="true">
          {/* Glows with subtle tracking */}
          <motion.div
            className="absolute rounded-full mix-blend-screen will-change-transform pro-home-glow-anim"
            style={{
              top: "-3rem", left: "-8rem", width: "34rem", height: "34rem",
              background: "radial-gradient(circle at 35% 35%, rgba(52, 211, 153, 0.62), rgba(52, 211, 153, 0))",
              x: useTransform(shiftX, v => v * -1.2),
              y: useTransform(shiftY, v => v * -1)
            }}
          />
          <motion.div
            className="absolute rounded-full mix-blend-screen will-change-transform pro-home-glow-anim"
            style={{
              top: "20%", right: "-9rem", width: "30rem", height: "30rem",
              background: "radial-gradient(circle at 50% 50%, rgba(56, 189, 248, 0.45), rgba(56, 189, 248, 0))",
              animationDelay: "-2.6s",
              x: useTransform(shiftX, v => v * 0.95),
              y: useTransform(shiftY, v => v * 0.8)
            }}
          />
          <motion.div
            className="absolute rounded-full mix-blend-screen will-change-transform pro-home-glow-anim"
            style={{
              bottom: "-10rem", left: "28%", width: "28rem", height: "28rem",
              background: "radial-gradient(circle at 45% 45%, rgba(129, 140, 248, 0.35), rgba(129, 140, 248, 0))",
              animationDelay: "-5.1s",
              x: useTransform(shiftX, v => v * 1.45),
              y: useTransform(shiftY, v => v * 1.2)
            }}
          />
          <motion.div
            className="absolute inset-0 opacity-[0.42]"
            style={{
              backgroundImage: "linear-gradient(to right, rgba(148, 163, 184, 0.09) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.09) 1px, transparent 1px)",
              backgroundSize: "54px 54px",
              maskImage: "radial-gradient(circle at center, rgba(0, 0, 0, 0.88), transparent 75%)",
              x: useTransform(shiftX, v => v * -0.2),
              y: useTransform(shiftY, v => v * -0.2),
              animation: "pro-home-grid-drift 20s linear infinite"
            }}
          />
        </motion.div>

        {/* Ambient wind & particles */}
        <div className="absolute inset-0 z-[1] pointer-events-none overflow-hidden" aria-hidden="true">
          {windStreams.map((stream) => (
            <motion.span
              key={stream.id}
              className="absolute h-px bg-gradient-to-r from-transparent via-slate-300/80 to-transparent"
              style={{
                top: `${stream.top}%`,
                left: "-25%",
                width: stream.length,
                opacity: stream.opacity,
              }}
              animate={{
                x: ["0vw", "150vw"],
              }}
              transition={{
                duration: stream.duration,
                repeat: Infinity,
                ease: "linear",
                delay: stream.delay,
              }}
            />
          ))}
          {atmosphereParticles.map((particle) => (
            <motion.span
              key={particle.id}
              className="absolute rounded-full bg-emerald-300/85 shadow-[0_0_20px_rgba(16,185,129,0.45)]"
              style={{
                left: particle.left,
                top: particle.top,
                width: particle.size,
                height: particle.size,
                x: useTransform(shiftX, v => v * -0.6),
                y: useTransform(shiftY, v => v * -0.45)
              }}
              animate={{
                opacity: [particle.opacity * 0.45, particle.opacity, particle.opacity * 0.45],
              }}
              transition={{
                duration: particle.duration,
                repeat: Infinity,
                ease: "easeInOut",
                delay: particle.delay,
              }}
            />
          ))}
        </div>

        <div className="relative z-10 mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:py-24">
          <motion.div
            className="flex flex-col justify-center"
            variants={staggerContainer}
            initial="hidden"
            animate="show"
          >
            <motion.div variants={fadeInUp} className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-emerald-200 dark:border-emerald-400/30 bg-emerald-50 dark:bg-emerald-400/10 px-3 py-1 text-sm text-emerald-700 dark:text-emerald-200 transition-colors">
              <LockKeyhole size={15} /> Verified procurement workspace
            </motion.div>
            <motion.h1 variants={fadeInUp} className="max-w-3xl text-4xl font-black leading-tight tracking-normal text-slate-900 dark:text-white sm:text-6xl transition-colors">
              Procurement operations with verification, audit trails and live service APIs.
            </motion.h1>
            <motion.p variants={fadeInUp} className="mt-6 max-w-2xl text-lg leading-8 text-slate-600 dark:text-slate-300 transition-colors">
              A high-security operating system for tenders, offers, contracts and reports. Built for teams that need trust before access.
            </motion.p>
            <motion.div variants={fadeInUp} className="mt-8 flex flex-col gap-3 sm:flex-row">
              <motion.a
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                href="/account/signup"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 dark:bg-emerald-400 px-5 py-3 font-bold text-white dark:text-slate-950 hover:bg-emerald-500 dark:hover:bg-emerald-300 transition-colors shadow-lg shadow-emerald-600/20"
              >
                Create verified account <ArrowRight size={18} />
              </motion.a>
              <motion.a
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                href="/admin"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-white/15 px-5 py-3 font-bold text-slate-700 dark:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
              >
                Admin sign in
              </motion.a>
            </motion.div>
          </motion.div>

          <motion.div
            className="relative"
            initial={{ opacity: 0, scale: 0.9, rotateX: 10 }}
            animate={{ opacity: 1, scale: 1, rotateX: 0 }}
            transition={{ type: "spring", stiffness: 100, damping: 20, delay: 0.3 }}
            style={{ perspective: 1200 }}
          >
            <motion.div
              className="relative rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101a1f] p-3 shadow-2xl dark:shadow-[0_28px_80px_rgba(2,6,23,0.8)] transition-colors"
              style={{ rotateX: tiltX, rotateY: tiltY, transformStyle: "preserve-3d" }}
            >
              <div className="absolute inset-[-1px] rounded-2xl bg-gradient-to-br from-emerald-400/20 via-transparent to-sky-400/20 opacity-50 pointer-events-none" />

              <div className="relative rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-[#0b1418]/95 transform-style-3d overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  </div>
                  <div className="text-xs text-slate-400 dark:text-slate-500 transition-colors">secure.safetender.eu/dashboard</div>
                </div>
                <div className="grid gap-3 p-4 sm:grid-cols-3">
                  {metrics.slice(0, 3).map(([value, label], idx) => (
                    <motion.div
                      key={label}
                      className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.03] p-4 shadow-sm dark:shadow-none transition-colors"
                      animate={{ y: [0, -6, 0] }}
                      transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: idx * 1.4 }}
                    >
                      <div className="text-2xl font-black text-slate-900 dark:text-white">{value}</div>
                      <div className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{label}</div>
                    </motion.div>
                  ))}
                </div>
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
                        <motion.div
                          key={item}
                          whileHover={{ x: 4, backgroundColor: "rgba(20, 184, 166, 0.05)" }}
                          className="flex items-center justify-between rounded-lg bg-slate-100/50 dark:bg-slate-950/70 px-3 py-3 transition-colors cursor-pointer"
                        >
                          <div className="text-sm text-slate-700 dark:text-slate-200">{item}</div>
                          <span className={index === 0 ? "text-emerald-600 dark:text-emerald-300" : index === 1 ? "text-amber-600 dark:text-amber-200" : "text-sky-600 dark:text-sky-300"}>
                            <CheckCircle2 size={17} />
                          </span>
                        </motion.div>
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
            </motion.div>
          </motion.div>
        </div>
      </motion.section>

      <section id="platform" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <motion.div
          className="grid gap-4 md:grid-cols-3"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-100px" }}
          variants={staggerContainer}
        >
          {audiences.map((item) => (
            <motion.article
              key={item.title}
              variants={fadeInUp}
              whileHover={{ y: -8, scale: 1.02 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="relative rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101a1f] p-6 shadow-sm dark:shadow-none transition-colors group cursor-default"
            >
              <div className="absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100 bg-gradient-to-br from-emerald-500/5 to-transparent pointer-events-none" />
              <item.icon className="mb-5 text-emerald-600 dark:text-emerald-300" size={28} />
              <h2 className="text-xl font-bold text-slate-900 dark:text-white transition-colors">{item.title}</h2>
              <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-slate-400 transition-colors">{item.text}</p>
            </motion.article>
          ))}
        </motion.div>
      </section>

      <section id="security" className="border-y border-slate-200 dark:border-white/10 bg-slate-100/50 dark:bg-[#0b1418] transition-colors">
        <motion.div
          className="mx-auto grid max-w-7xl gap-8 px-4 py-16 sm:px-6 lg:grid-cols-4"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-100px" }}
          variants={staggerContainer}
        >
          {metrics.map(([value, label]) => (
            <motion.div key={label} variants={fadeInUp}>
              <div className="text-3xl font-black text-slate-900 dark:text-white transition-colors">{value}</div>
              <div className="mt-2 text-sm text-slate-600 dark:text-slate-400 transition-colors">{label}</div>
            </motion.div>
          ))}
        </motion.div>
      </section>

      <section id="workflow" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ type: "spring", stiffness: 100, damping: 20 }}
          className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101a1f] p-6 sm:p-8 shadow-sm dark:shadow-none transition-colors"
        >
          <div className="max-w-2xl">
            <h2 className="text-3xl font-black text-slate-900 dark:text-white transition-colors">From public plan to signed contract</h2>
            <p className="mt-3 text-slate-600 dark:text-slate-400 transition-colors">
              Every object in the system is connected: plan items become tenders, tenders collect lots and criteria, offers move through evaluation, and contracts carry milestones.
            </p>
          </div>
          <motion.div
            className="mt-8 grid gap-3 md:grid-cols-4"
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-50px" }}
            variants={staggerContainer}
          >
            {["Plan", "Tender", "Evaluation", "Contract"].map((step, index) => (
              <motion.div
                key={step}
                variants={fadeInUp}
                whileHover={{ y: -4, scale: 1.03, borderColor: "rgba(16, 185, 129, 0.4)" }}
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-950/50 p-4 shadow-sm dark:shadow-none transition-colors cursor-default"
              >
                <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 dark:bg-emerald-400 text-sm font-black text-white dark:text-slate-950 transition-colors">
                  {index + 1}
                </div>
                <div className="font-bold text-slate-900 dark:text-white transition-colors">{step}</div>
                <div className="mt-2 text-sm text-slate-500 transition-colors">Controlled transitions, permissions and audit logs.</div>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>
      </section>
    </main>
  );
}

function MailDot() {
  return <span className="h-4 w-4 rounded-sm border border-emerald-600 dark:border-emerald-300 bg-emerald-600/20 dark:bg-emerald-300/20 transition-colors" />;
}
