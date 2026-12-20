export function SkeletonCard({ className = '' }) {
  return (
    <div className={`glass-card animate-pulse p-6 ${className}`}>
      <div className="h-4 w-28 rounded bg-slate-800" />
      <div className="mt-4 h-8 w-20 rounded bg-slate-800" />
      <div className="mt-3 h-3 w-36 rounded bg-slate-800/70" />
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="glass-card h-44 animate-pulse bg-slate-900/60" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="glass-card h-80 animate-pulse bg-slate-900/60" />
        <div className="glass-card h-80 animate-pulse bg-slate-900/60" />
      </div>
    </div>
  );
}
