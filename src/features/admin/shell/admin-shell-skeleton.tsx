import { Skeleton } from "../ui/primitives";

/** Static shell shown while the session is verified on the server. */
export function AdminShellSkeleton() {
  return (
    <div className="flex min-h-dvh bg-background" aria-busy="true" aria-label="Loading admin portal">
      <aside className="hidden h-dvh w-[17rem] shrink-0 border-r border-border bg-surface lg:block">
        <div aria-hidden="true" className="awning h-3.5 [--awning-stripe:18px]" />
        <div className="p-5">
          <Skeleton className="mb-8 h-8 w-40" />
          {Array.from({ length: 10 }, (_, i) => (
            <Skeleton key={i} className="mb-2 h-9 w-full" />
          ))}
        </div>
      </aside>
      <div className="flex-1">
        <div className="h-16 border-b border-border" />
        <div className="mx-auto max-w-[1400px] px-4 py-7 sm:px-6 lg:px-10">
          <Skeleton className="mb-7 h-9 w-56" />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="h-28 w-full" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
