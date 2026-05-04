import { type ReactNode } from "react";
import { cn } from "../../utils/cn";

export function GlassCard({
  children,
  className,
  ...rest
}: {
  children: ReactNode;
  className?: string;
} & React.ComponentProps<"div">): React.ReactElement {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[color:var(--ui-border)] bg-[color:var(--glass-card-bg)] shadow-[0_12px_40px_var(--glass-card-shadow)] backdrop-blur-xl",
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}
