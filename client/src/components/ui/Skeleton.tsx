import { cn } from "../../utils/cn";

export function Skeleton({ className }: { className?: string }): React.ReactElement {
  return (
    <div
      className={cn(
        "skeleton-shimmer animate-pulse rounded-xl bg-[length:200%_100%]",
        className
      )}
    />
  );
}

export function PostCardSkeleton(): React.ReactElement {
  return (
    <div className="space-y-3 rounded-2xl border border-[color:var(--ui-border)] bg-[color:var(--glass-card-bg)] p-4 backdrop-blur-xl">
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-3 w-20" />
        </div>
      </div>
      <Skeleton className="aspect-square w-full rounded-xl" />
      <Skeleton className="h-4 w-full" />
    </div>
  );
}
