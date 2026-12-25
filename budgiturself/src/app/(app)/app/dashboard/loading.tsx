function Skeleton({ className }: { className: string }) {
  return (
    <div className={`animate-pulse rounded-xl border border-hairline bg-quiet ${className}`} />
  );
}

export default function DashboardLoading() {
  return (
    <>
      <div className="flex min-h-dvh flex-col bg-hero lg:hidden">
        <div className="h-[330px]" />
        <div className="flex-1 rounded-t-[28px] bg-canvas" />
      </div>
      <div className="mx-auto hidden max-w-7xl space-y-6 px-8 pt-28 lg:block">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-[320px]" />
        <div className="grid grid-cols-2 gap-6">
          <Skeleton className="h-[520px]" />
          <Skeleton className="h-[520px]" />
        </div>
      </div>
    </>
  );
}
