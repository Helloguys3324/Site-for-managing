import { cn } from "@/lib/utils";

const VARIANTS = {
  primary:
    "bg-gradient-to-b from-[#5c7eb8] to-[#3f67a8] text-white border border-[#26426f] shadow-[0_1px_0_rgba(255,255,255,0.2)_inset,0_8px_18px_rgba(43,72,118,0.24)] hover:brightness-105",
  secondary:
    "bg-white/90 text-slate-700 border border-slate-300 hover:bg-white shadow-[0_1px_0_rgba(255,255,255,0.8)_inset,0_8px_18px_rgba(15,23,42,0.09)]",
  danger:
    "bg-gradient-to-b from-[#d86c72] to-[#c44d55] text-white border border-[#7d343c] shadow-[0_1px_0_rgba(255,255,255,0.2)_inset,0_8px_18px_rgba(133,52,60,0.2)] hover:brightness-105",
  ghost: "text-slate-600 hover:bg-blue-50",
  success:
    "bg-gradient-to-b from-[#6c8f7c] to-[#537566] text-white border border-[#385345] shadow-[0_1px_0_rgba(255,255,255,0.2)_inset,0_8px_18px_rgba(56,83,69,0.2)] hover:brightness-105",
  outline_danger:
    "bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 shadow-[0_1px_0_rgba(255,255,255,0.7)_inset]",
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
