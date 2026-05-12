import { useEffect, useRef } from "react";
import { ArrowRight, BarChart3, CheckCircle2, FileCheck2, Gavel, LockKeyhole, Network, ShieldCheck } from "lucide-react";
import ThemeToggle from "@/components/shared/ThemeToggle";
import { motion, useScroll, useTransform, useSpring, useMotionValue } from "motion/react";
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

// Floating Card Component
const FloatingCard = ({ children, delay = 0, className = "" }) => {
  return (
    <motion.div
      className={className}
      animate={{ y: [0, -6, 0] }}
      transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay }}
    >
      {children}
    </motion.div>
  );
};

export default function Home() {
  const sceneRef = useRef(null);

  // Scroll animations for background elements
  const { scrollY } = useScroll();
  const y1 = useTransform(scrollY, [0, 1000], [0, 200]);
  const y2 = useTransform(scrollY, [0, 1000], [0, -100]);

  // Interactive 3D tilt for the dashboard shell
  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);

  // Smooth out the mouse values with springs
  const smoothMouseX = useSpring(mouseX, { stiffness: 100, damping: 20 });
  const smoothMouseY = useSpring(mouseY, { stiffness: 100, damping: 20 });

  // Map smoothed mouse positions to tilt angles and shifts
  const rotateX = useTransform(smoothMouseY, [0, 1], [7.5, -7.5]);
  const rotateY = useTransform(smoothMouseX, [0, 1], [-9, 9]);
  const shiftX = useTransform(smoothMouseX, [0, 1], [-17, 17]);
  const shiftY = useTransform(smoothMouseY, [0, 1], [-13, 13]);

  // Pass shift variables to CSS for particles and glow
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    const unsubscribeX = smoothMouseX.on("change", (latest) => {
      scene.style.setProperty("--shift-x", `${(latest - 0.5) * 34}px`);
    });

    const unsubscribeY = smoothMouseY.on("change", (latest) => {
      scene.style.setProperty("--shift-y", `${(latest - 0.5) * 26}px`);
    });

    return () => {
      unsubscribeX();
      unsubscribeY();
    };
  }, [smoothMouseX, smoothMouseY]);

  const handlePointerMove = (event) => {
    const rect = sceneRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;

    // Clamp between 0 and 1
    mouseX.set(Math.min(1, Math.max(0, x)));
    mouseY.set(Math.min(1, Math.max(0, y)));
  };

  const handlePointerLeave = () => {
    mouseX.set(0.5);
    mouseY.set(0.5);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1, delayChildren: 0.2 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { type: "spring", stiffness: 100, damping: 20 }
    }
  };

  return (
    <main
      ref={sceneRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="pro-home-root min-h-screen bg-slate-50 dark:bg-[#071013] text-slate-900 dark:text-slate-100 transition-colors overflow-hidden"
    >
      <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#071013]/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <a href="/" className="flex items-center gap-3 group">
            <motion.div
              whileHover={{ rotate: 90 }}
              transition={{ type: "spring", stiffness: 200, damping: 10 }}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 dark:bg-emerald-400 font-black text-white dark:text-slate-950 transition-colors"
            >
              S
            </motion.div>
            <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white transition-colors">SafeTender</span>
          </a>
          <nav className="hidden items-center gap-6 text-sm text-slate-600 dark:text-slate-300 md:flex transition-colors">
            <a href="#platform" className="hover:text-emerald-600 dark:hover:text-white transition-colors relative after:absolute after:-bottom-1 after:left-0 after:w-0 after:h-[2px] after:bg-emerald-600 after:transition-all hover:after:w-full">Platform</a>
            <a href="#security" className="hover:text-emerald-600 dark:hover:text-white transition-colors relative after:absolute after:-bottom-1 after:left-0 after:w-0 after:h-[2px] after:bg-emerald-600 after:transition-all hover:after:w-full">Security</a>
            <a href="#workflow" className="hover:text-emerald-600 dark:hover:text-white transition-colors relative after:absolute after:-bottom-1 after:left-0 after:w-0 after:h-[2px] after:bg-emerald-600 after:transition-all hover:after:w-full">Workflow</a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <motion.a
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              href="/account/signin"
              className="rounded-lg border border-slate-300 dark:border-white/15 px-3 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
            >
              Sign in
            </motion.a>
            <motion.a
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              href="/account/signup"
              className="hidden rounded-lg bg-emerald-600 dark:bg-emerald-400 px-3 py-2 text-sm font-semibold text-white dark:text-slate-950 hover:bg-emerald-500 dark:hover:bg-emerald-300 sm:inline-flex transition-colors shadow-lg shadow-emerald-600/20"
            >
              Get verified
            </motion.a>
          </div>
        </div>
      </header>

      <section className="pro-home-hero relative overflow-hidden border-b border-slate-200 dark:border-white/10 transition-colors min-h-[90vh] flex items-center">
        <motion.div style={{ y: y1 }} className="pro-home-backdrop" aria-hidden="true">
          <div className="pro-home-glow pro-home-glow--one" />
          <div className="pro-home-glow pro-home-glow--two" />
          <div className="pro-home-glow pro-home-glow--three" />
          <div className="pro-home-grid-lines" />
        </motion.div>

        <motion.div style={{ y: y2 }} className="pro-home-wind-layer" aria-hidden="true">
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
        </motion.div>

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

        <div className="relative z-10 mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:py-24">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="flex flex-col justify-center"
          >
            <motion.div variants={itemVariants} className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-emerald-200 dark:border-emerald-400/30 bg-emerald-50 dark:bg-emerald-400/10 px-3 py-1 text-sm text-emerald-700 dark:text-emerald-200 transition-colors shadow-sm">
              <LockKeyhole size={15} /> Verified procurement workspace
            </motion.div>

            <motion.h1 variants={itemVariants} className="max-w-3xl text-4xl font-black leading-tight tracking-normal text-slate-900 dark:text-white sm:text-6xl transition-colors">
              Procurement operations with verification, audit trails and <span className="text-emerald-600 dark:text-emerald-400">live service APIs.</span>
            </motion.h1>

            <motion.p variants={itemVariants} className="mt-6 max-w-2xl text-lg leading-8 text-slate-600 dark:text-slate-300 transition-colors">
              A high-security operating system for tenders, offers, contracts and reports. Built for teams that need trust before access.
            </motion.p>

            <motion.div variants={itemVariants} className="mt-8 flex flex-col gap-3 sm:flex-row">
              <motion.a
                whileHover={{ scale: 1.05, boxShadow: "0px 10px 20px rgba(5, 150, 105, 0.2)" }}
                whileTap={{ scale: 0.95 }}
                href="/account/signup"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 dark:bg-emerald-400 px-5 py-3 font-bold text-white dark:text-slate-950 hover:bg-emerald-500 dark:hover:bg-emerald-300 transition-all duration-200"
              >
                Create verified account <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
              </motion.a>
              <motion.a
                whileHover={{ scale: 1.05, backgroundColor: "rgba(241, 245, 249, 0.5)" }}
                whileTap={{ scale: 0.95 }}
                href="/admin"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-white/15 px-5 py-3 font-bold text-slate-700 dark:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
              >
                Admin sign in
              </motion.a>
            </motion.div>
          </motion.div>

          <div className="relative flex items-center perspective-1000" style={{ perspective: "1200px" }}>
            <motion.div
              style={{ rotateX, rotateY, x: shiftX, y: shiftY, z: 50 }}
              initial={{ opacity: 0, scale: 0.9, rotateX: 10, rotateY: -10 }}
              animate={{ opacity: 1, scale: 1, rotateX: 0, rotateY: 0 }}
              transition={{ duration: 1, type: "spring", stiffness: 50, delay: 0.3 }}
              className="w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-white/40 dark:bg-[#101a1f]/80 p-3 shadow-2xl dark:shadow-[0_20px_50px_rgba(0,0,0,0.5)] backdrop-blur-sm transition-colors"
            >
              <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/90 dark:bg-[#0b1418]/95 overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 px-4 py-3 bg-white/50 dark:bg-black/20">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full bg-red-400/80 shadow-sm" />
                    <span className="h-3 w-3 rounded-full bg-amber-300/80 shadow-sm" />
                    <span className="h-3 w-3 rounded-full bg-emerald-400/80 shadow-sm" />
                  </div>
                  <div className="flex items-center justify-center flex-1 ml-4">
                    <div className="w-full max-w-[200px] h-6 rounded bg-slate-200/50 dark:bg-white/5 text-[10px] text-center flex items-center justify-center text-slate-500 dark:text-slate-400 border border-slate-200/50 dark:border-white/5">
                      <LockKeyhole size={10} className="mr-1 opacity-50" /> secure.safetender.eu/dashboard
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 p-4 sm:grid-cols-3 bg-gradient-to-b from-slate-50 to-white dark:from-[#0b1418] dark:to-[#080d10]">
                  {metrics.slice(0, 3).map(([value, label], i) => (
                    <FloatingCard
                      key={label}
                      delay={i * 0.7}
                      className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.03] p-4 shadow-sm dark:shadow-none transition-colors hover:shadow-md dark:hover:bg-white/[0.05]"
                    >
                      <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight">{value}</div>
                      <div className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400 font-medium">{label}</div>
                    </FloatingCard>
                  ))}
                </div>

                <div className="grid gap-4 p-4 pt-0 lg:grid-cols-[1fr_.8fr] pb-6">
                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.6, duration: 0.5 }}
                    className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.03] p-4 shadow-sm dark:shadow-none transition-colors"
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <div>
                        <div className="text-sm font-semibold text-slate-900 dark:text-white">Tender pipeline</div>
                        <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-1 transition-colors">Submission, evaluation, award</div>
                      </div>
                      <div className="h-8 w-8 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                        <BarChart3 size={16} className="text-emerald-600 dark:text-emerald-400" />
                      </div>
                    </div>
                    <div className="space-y-3">
                      {["Cloud Infrastructure Services", "Medical Equipment Supply", "Cybersecurity Audit"].map((item, index) => (
                        <motion.div
                          key={item}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.8 + (index * 0.1) }}
                          whileHover={{ x: 4, backgroundColor: "rgba(241, 245, 249, 1)" }}
                          className="group flex items-center justify-between rounded-lg bg-slate-50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800 px-3 py-3 transition-all cursor-pointer"
                        >
                          <div className="text-[13px] font-medium text-slate-700 dark:text-slate-300 group-hover:text-emerald-700 dark:group-hover:text-emerald-300 transition-colors">{item}</div>
                          <span className={index === 0 ? "text-emerald-500" : index === 1 ? "text-amber-500" : "text-sky-500"}>
                            <CheckCircle2 size={16} className="opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all" />
                          </span>
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.7, duration: 0.5 }}
                    className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.03] p-4 shadow-sm dark:shadow-none transition-colors flex flex-col"
                  >
                    <div className="mb-4 text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                      <ShieldCheck size={16} className="text-emerald-600 dark:text-emerald-400" /> Verification layer
                    </div>
                    <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300 flex-1 flex flex-col justify-center">
                      <motion.div whileHover={{ x: 2 }} className="flex items-center gap-3 p-2 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                        <MailDot /> <span className="font-medium text-[13px]">Email link required</span>
                      </motion.div>
                      <motion.div whileHover={{ x: 2 }} className="flex items-center gap-3 p-2 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                        <div className="h-5 w-5 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                          <LockKeyhole size={12} className="text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <span className="font-medium text-[13px]">Strong password policy</span>
                      </motion.div>
                      <motion.div whileHover={{ x: 2 }} className="flex items-center gap-3 p-2 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                        <div className="h-5 w-5 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                          <Network size={12} className="text-amber-600 dark:text-amber-400" />
                        </div>
                        <span className="font-medium text-[13px]">QR robot check</span>
                      </motion.div>
                    </div>
                  </motion.div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <section id="platform" className="mx-auto max-w-7xl px-4 py-24 sm:px-6 relative">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl font-black text-slate-900 dark:text-white mb-4">Built for every stakeholder</h2>
          <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">One unified platform connecting public authorities, suppliers, and auditors with distinct, secure portals.</p>
        </motion.div>

        <div className="grid gap-6 md:grid-cols-3">
          {audiences.map((item, index) => (
            <motion.article
              key={item.title}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, delay: index * 0.15 }}
              whileHover={{
                y: -10,
                transition: { duration: 0.2 }
              }}
              className="relative group rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101a1f] p-8 shadow-sm dark:shadow-none transition-all duration-300 hover:border-emerald-500/50 dark:hover:border-emerald-400/50 hover:shadow-xl hover:shadow-emerald-900/5 overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-10 transition-opacity duration-300">
                <item.icon size={100} className="text-emerald-500" />
              </div>

              <div className="relative z-10">
                <div className="mb-6 h-14 w-14 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 group-hover:scale-110 group-hover:bg-emerald-100 dark:group-hover:bg-emerald-800/30 transition-all duration-300">
                  <item.icon size={28} />
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white transition-colors mb-3">{item.title}</h3>
                <p className="text-sm leading-relaxed text-slate-500 dark:text-slate-400 transition-colors">{item.text}</p>
              </div>
            </motion.article>
          ))}
        </div>
      </section>

      <section id="security" className="relative border-y border-slate-200 dark:border-white/10 bg-slate-100/50 dark:bg-[#0b1418] transition-colors overflow-hidden">
        <div className="absolute inset-0 bg-[url('/noise.png')] opacity-20 mix-blend-overlay pointer-events-none"></div>
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1 }}
          className="mx-auto grid max-w-7xl gap-8 px-4 py-20 sm:px-6 lg:grid-cols-4 relative z-10"
        >
          {metrics.map(([value, label], index) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ type: "spring", stiffness: 50, delay: index * 0.1 }}
              className="text-center p-6 rounded-2xl hover:bg-white/60 dark:hover:bg-white/5 transition-colors border border-transparent hover:border-slate-200 dark:hover:border-white/10"
            >
              <div className="text-4xl font-black text-emerald-600 dark:text-emerald-400 transition-colors mb-2 tracking-tight">{value}</div>
              <div className="text-sm font-medium text-slate-600 dark:text-slate-400 transition-colors uppercase tracking-wider">{label}</div>
            </motion.div>
          ))}
        </motion.div>
      </section>

      <section id="workflow" className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.7 }}
          className="rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101a1f] p-8 sm:p-12 shadow-xl dark:shadow-[0_20px_40px_rgba(0,0,0,0.4)] transition-colors relative overflow-hidden"
        >
          {/* Decorative background element */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>

          <div className="max-w-2xl relative z-10">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 text-sm font-medium mb-6"
            >
              <Network size={14} className="text-emerald-500" /> Seamless Lifecycle
            </motion.div>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white transition-colors tracking-tight">From public plan to signed contract</h2>
            <p className="mt-4 text-lg text-slate-600 dark:text-slate-400 transition-colors leading-relaxed">
              Every object in the system is connected: plan items become tenders, tenders collect lots and criteria, offers move through evaluation, and contracts carry milestones.
            </p>
          </div>

          <div className="mt-12 grid gap-4 md:grid-cols-4 relative z-10">
            {["Plan", "Tender", "Evaluation", "Contract"].map((step, index) => (
              <motion.div
                key={step}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.2 + (index * 0.1) }}
                whileHover={{ y: -5, scale: 1.02 }}
                className="group rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-slate-900/50 p-6 shadow-sm hover:shadow-md transition-all duration-300 hover:border-emerald-500/50 hover:bg-white dark:hover:bg-slate-800/80 relative overflow-hidden"
              >
                {/* Connecting line (except last item) */}
                {index < 3 && (
                  <div className="hidden md:block absolute top-10 -right-4 w-8 h-[2px] bg-slate-200 dark:bg-slate-700 z-0 group-hover:bg-emerald-400/50 transition-colors"></div>
                )}

                <div className="relative z-10">
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 dark:bg-emerald-500 text-base font-black text-white shadow-lg shadow-emerald-600/30 group-hover:scale-110 transition-transform duration-300">
                    {index + 1}
                  </div>
                  <div className="text-lg font-bold text-slate-900 dark:text-white transition-colors mb-2">{step}</div>
                  <div className="text-sm text-slate-500 dark:text-slate-400 transition-colors leading-relaxed">Controlled transitions, permissions and audit logs.</div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>
    </main>
  );
}

function MailDot() {
  return (
    <div className="h-5 w-5 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
      <span className="h-2 w-2 rounded-[2px] border border-emerald-600 dark:border-emerald-400 bg-emerald-600/80 dark:bg-emerald-400/80 transition-colors" />
    </div>
  );
}
