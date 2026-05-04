import { cn } from "../../utils/cn";

export function Avatar({
  src,
  alt,
  size = "md",
  online,
  className,
}: {
  src?: string;
  alt: string;
  size?: "sm" | "md" | "lg" | "xl";
  online?: boolean;
  className?: string;
}): React.ReactElement {
  const dim =
    size === "sm"
      ? "h-8 w-8"
      : size === "md"
        ? "h-10 w-10"
        : size === "lg"
          ? "h-12 w-12"
          : "h-20 w-20";
  return (
    <div className={cn("relative inline-flex shrink-0", className)}>
      <div
        className={cn(
          "overflow-hidden rounded-full ring-2 ring-[color:var(--ui-avatar-ring)] bg-gradient-accent",
          dim
        )}
      >
        {src ? (
          <img src={src} alt={alt} className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-sm font-semibold text-white">
            {alt.slice(0, 2).toUpperCase()}
          </span>
        )}
      </div>
      {online !== undefined && (
        <span
          className={cn(
            "absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-[var(--bg-page)]",
            online ? "bg-[var(--dot-online)]" : "bg-slate-500"
          )}
          title={online ? "Online" : "Offline"}
        />
      )}
    </div>
  );
}
