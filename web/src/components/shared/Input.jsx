import { cn } from "@/lib/utils";

/**
 * Input — styled text input, compatible with React Hook Form.
 */
export default function Input({
  label,
  id,
  error,
  hint,
  icon: Icon,
  className,
  containerClassName,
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
          {props.required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
            <Icon size={16} className="text-slate-400" />
          </div>
        )}
        <input
          id={id}
          className={cn(
            "w-full rounded-xl border text-sm text-slate-900 placeholder-slate-400",
            "focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400",
            "disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed",
            "shadow-[0_1px_0_rgba(255,255,255,0.7)_inset]",
            error ? "border-red-300 bg-red-50" : "border-slate-200 bg-white",
            Icon ? "pl-9 pr-4 py-2.5" : "px-4 py-2.5",
            className,
          )}
          {...props}
        />
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
      {hint && !error && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

/**
 * Textarea variant.
 */
export function Textarea({
  label,
  id,
  error,
  hint,
  rows = 4,
  className,
  containerClassName,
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
          {props.required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}
      <textarea
        id={id}
        rows={rows}
        className={cn(
          "w-full rounded-xl border text-sm text-slate-900 placeholder-slate-400 px-4 py-2.5",
          "focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 resize-none",
          "shadow-[0_1px_0_rgba(255,255,255,0.7)_inset]",
          error ? "border-red-300 bg-red-50" : "border-slate-200 bg-white",
          className,
        )}
        {...props}
      />
      {error && <p className="text-xs text-red-600">{error}</p>}
      {hint && !error && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
