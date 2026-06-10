export function PageLoader() {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        {/* Animated logo mark */}
        <div className="relative h-14 w-14">
          <div className="absolute inset-0 animate-ping rounded-full bg-blue-200 opacity-40" />
          <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground text-xl font-bold shadow-lg">
            A
          </div>
        </div>
        <div className="flex flex-col items-center gap-1">
          <p className="text-sm font-medium text-foreground">Al Maqam Foundation</p>
          <p className="text-xs text-muted-foreground">Loading your workspace…</p>
        </div>
      </div>
    </div>
  );
}
