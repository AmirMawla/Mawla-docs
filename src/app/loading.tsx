export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-background">
      <div className="h-14 border-b border-border/80 bg-background/90" />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-8 space-y-2">
          <div className="h-8 w-56 animate-pulse rounded bg-muted" />
          <div className="h-4 w-80 animate-pulse rounded bg-muted/70" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-xl border border-border/70 bg-card"
            />
          ))}
        </div>
      </main>
    </div>
  );
}
