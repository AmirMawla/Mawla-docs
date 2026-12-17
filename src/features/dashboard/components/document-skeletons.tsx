import type { ViewMode } from "@/features/dashboard/components/dashboard-toolbar";

interface DocumentSkeletonsProps {
  viewMode: ViewMode;
  count?: number;
}

export function DocumentSkeletons({
  viewMode,
  count = 6,
}: DocumentSkeletonsProps) {
  const items = Array.from({ length: count }, (_, idx) => idx);

  if (viewMode === "list") {
    return (
      <div className="space-y-2.5" aria-label="Loading documents">
        {items.map((idx) => (
          <div
            key={idx}
            className="flex items-center justify-between gap-4 rounded-xl border border-border/70 bg-card px-4 py-3.5"
          >
            <div className="flex flex-1 items-center gap-3">
              <div className="size-9 animate-pulse rounded-xl bg-muted" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-48 animate-pulse rounded bg-muted" />
                <div className="h-3 w-3/4 animate-pulse rounded bg-muted/70" />
              </div>
            </div>
            <div className="hidden h-4 w-28 animate-pulse rounded bg-muted/70 sm:block" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      aria-label="Loading documents"
    >
      {items.map((idx) => (
        <div
          key={idx}
          className="flex flex-col justify-between overflow-hidden rounded-2xl border border-border/70 bg-card"
        >
          <div className="h-24 animate-pulse border-b border-border/60 bg-muted/60" />
          <div className="space-y-3 p-4">
            <div className="h-5 w-16 animate-pulse rounded-full bg-muted" />
            <div className="h-4 w-4/5 animate-pulse rounded bg-muted" />
            <div className="space-y-1.5">
              <div className="h-3 w-full animate-pulse rounded bg-muted/70" />
              <div className="h-3 w-2/3 animate-pulse rounded bg-muted/70" />
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-border/50 pt-3">
              <div className="flex items-center gap-2">
                <div className="size-6 animate-pulse rounded-full bg-muted" />
                <div className="h-3 w-20 animate-pulse rounded bg-muted/80" />
              </div>
              <div className="h-3 w-20 animate-pulse rounded bg-muted/70" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
