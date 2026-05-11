import { cn } from "@/lib/utils";

const VARIANTS = {
  primary:
    "bg-gradient-to-b from-[#5c7eb8] to-[#3f67a8] dark:from-[#3a588b] dark:to-[#224579] text-white border border-[#26426f] dark:border-[#152748] shadow-[0_1px_0_rgba(255,255,255,0.2)_inset,0_8px_18px_rgba(43,72,118,0.24)] dark:shadow-[0_1px_0_rgba(255,255,255,0.1)_inset,0_8px_18px_rgba(0,0,0,0.5)] hover:brightness-105",
  secondary:
    "bg-white/90 dark:bg-[#101a1f]/90 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-[#243640] hover:bg-white dark:hover:bg-[#16242b] shadow-[0_1px_0_rgba(255,255,255,0.8)_inset,0_8px_18px_rgba(15,23,42,0.09)] dark:shadow-[0_1px_0_rgba(255,255,255,0.05)_inset,0_8px_18px_rgba(0,0,0,0.3)]",
  danger:
    "bg-gradient-to-b from-[#d86c72] to-[#c44d55] dark:from-[#ad4e53] dark:to-[#8c2d32] text-white border border-[#7d343c] dark:border-[#4d191d] shadow-[0_1px_0_rgba(255,255,255,0.2)_inset,0_8px_18px_rgba(133,52,60,0.2)] dark:shadow-[0_1px_0_rgba(255,255,255,0.1)_inset,0_8px_18px_rgba(0,0,0,0.5)] hover:brightness-105",
  ghost: "text-slate-600 dark:text-slate-400 hover:bg-blue-50 dark:hover:bg-[#1f333b] dark:hover:text-slate-200",
  success:
    "bg-gradient-to-b from-[#6c8f7c] to-[#537566] dark:from-[#496556] dark:to-[#324a3e] text-white border border-[#385345] dark:border-[#1e3026] shadow-[0_1px_0_rgba(255,255,255,0.2)_inset,0_8px_18px_rgba(56,83,69,0.2)] dark:shadow-[0_1px_0_rgba(255,255,255,0.1)_inset,0_8px_18px_rgba(0,0,0,0.5)] hover:brightness-105",
  outline_danger:
    "bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 hover:bg-red-100 dark:hover:bg-red-900/40 shadow-[0_1px_0_rgba(255,255,255,0.7)_inset] dark:shadow-[0_1px_0_rgba(255,255,255,0.05)_inset]",
};

const SIZES = {
  sm: "px-3 py-1.5 text-xs",
  md: "px-4 py-2.5 text-sm",
  lg: "px-6 py-2.5 text-sm",
};

/**
 * Button — consistent action button.
 */
export default function Button({
  children,
  variant = "primary",
  size = "md",
  disabled,
  loading,
  onClick,
  type = "button",
  className,
  href,
}) {
  const base = cn(
    "inline-flex items-center justify-center gap-2 rounded-xl font-semibold tracking-[-0.01em]",
    "transition-[transform,box-shadow,background-color,filter] duration-150",
    "active:translate-y-[0.5px] disabled:opacity-50 disabled:cursor-not-allowed",
    "focus-visible:ring-2 focus-visible:ring-blue-400/45 focus-visible:ring-offset-1",
    VARIANTS[variant],
    SIZES[size],
    className,
  );

  if (href) {
    return (
      <a href={href} className={base}>
        {children}
      </a>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={base}
    >
      {loading ? (
        <>
          <span className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-current border-t-transparent" />
          {children}
        </>
      ) : (
        children
      )}
    </button>
  );
}
