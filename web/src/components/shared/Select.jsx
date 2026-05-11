import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";

/**
 * Select — styled native select input.
 */
export default function Select({
  label,
  id,
  error,
  hint,
  options = [],
  containerClassName,
  className,
  placeholder,
  ...props
}) {
  return (
    <div className={cn("space-y-1", containerClassName)}>
      {label && (
        <label
          htmlFor={id}
          className="block text-sm font-medium text-slate-700"
        >
          {label}
        </label>
      )}
      <div className="relative">
        <select
          id={id}
          className={cn(
            "w-full appearance-none rounded-xl border text-sm text-slate-900 px-4 py-2.5 pr-9",
            "focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400",
            "disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed",
            "shadow-[0_1px_0_rgba(255,255,255,0.7)_inset]",
            error ? "border-red-300 bg-red-50" : "border-slate-200 bg-white",
            className,
          )}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => (
            <option key={opt.value ?? opt} value={opt.value ?? opt}>
              {opt.label ?? opt}
            </option>
          ))}
        </select>
        <ChevronDown
          size={16}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
        />
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
      {hint && !error && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
