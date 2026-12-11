export default function SkeletonCard() {
  return (
    <div className="card-surface p-5 animate-pulse space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2 flex-1">
          <div className="h-5 bg-stone-200 rounded w-2/5" />
          <div className="h-4 bg-stone-100 rounded w-1/4" />
        </div>
        <div className="h-6 bg-stone-200 rounded-full w-20" />
      </div>
      <div className="space-y-2">
        <div className="h-3.5 bg-stone-100 rounded w-full" />
        <div className="h-3.5 bg-stone-100 rounded w-4/5" />
      </div>
      <div className="flex gap-2 pt-1">
        <div className="h-6 bg-stone-100 rounded-full w-16" />
        <div className="h-6 bg-stone-100 rounded-full w-20" />
        <div className="h-6 bg-stone-100 rounded-full w-14" />
      </div>
    </div>
  );
}