import { type ButtonHTMLAttributes, forwardRef } from "react";
import { cn } from "../../utils/cn";

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "outline" }
>(function Button({ className, variant = "primary", children, ...props }, ref) {
  const styles =
    variant === "primary"
      ? "gradient-accent text-white shadow-lg shadow-violet-500/25 hover:shadow-violet-500/40 active:scale-[0.98]"
      : variant === "outline"
        ? "border border-[color:var(--ui-border-strong)] bg-[color:var(--ui-chip-inactive-bg)] hover:bg-[color:var(--ui-chip-inactive-hover)] active:scale-[0.98]"
        : "bg-transparent hover:bg-[color:var(--ui-hover-strong)] active:scale-[0.98]";

  return (
    <button
      ref={ref}
      className={cn(
        "inline-flex min-h-11 items-center justify-center rounded-xl px-4 py-2 text-sm font-semibold transition-transform transition-colors duration-200 disabled:opacity-50",
        styles,
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
});
