import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/*
 * Loading placeholders that copy each screen's layout (same widths, cards and row heights),
 * so nothing jumps when the real content arrives.
 */

/** A placeholder bar on the dark hero card. */
function HeroBar({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-white/10", className)} />;
}

/** The dark hero card: label, big figure, a note line, then whatever `children` add below. */
export function HeroCardSkeleton({ children }: { children?: React.ReactNode }) {
  return (
    <section className="rounded-3xl bg-hero p-5 shadow-xl shadow-black/20 ring-1 ring-white/5 lg:p-6">
      <HeroBar className="h-5 w-28" />
      <HeroBar className="mt-1 h-[2.6rem] w-52 rounded-lg" />
      <HeroBar className="mt-2 h-4 w-44 bg-white/8" />
      {children}
    </section>
  );
}

/** The two side-by-side figures at the bottom of a hero card. */
export function HeroPairSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("grid grid-cols-2", className)}>
      <div className="pr-4">
        <HeroBar className="h-4 w-24 bg-white/8" />
        <HeroBar className="mt-1 h-7 w-28" />
      </div>
      <div className="border-l border-white/10 pl-4">
        <HeroBar className="h-4 w-20 bg-white/8" />
        <HeroBar className="mt-1 h-7 w-24" />
      </div>
    </div>
  );
}

/** PageHeader: a title, an optional subtitle line, and optional content on the right. */
export function PageHeaderSkeleton({
  titleWidth,
  subtitleWidth,
  children,
}: {
  titleWidth: string;
  subtitleWidth?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="mb-4 flex items-end justify-between gap-3 px-1 pt-1">
      <div>
        <div className="py-1">
          <Skeleton className={cn("h-6", titleWidth)} />
        </div>
        {subtitleWidth && (
          <div className="py-0.5">
            <Skeleton className={cn("h-4", subtitleWidth)} />
          </div>
        )}
      </div>
      {children}
    </header>
  );
}

/** A section heading (text-lg) with an optional figure on the right. */
export function SectionTitleSkeleton({ width, aside = true, className }: { width: string; aside?: boolean; className?: string }) {
  return (
    <div className={cn("flex items-center justify-between px-1", className)}>
      <Skeleton className={cn("my-0.5 h-6", width)} />
      {aside && <Skeleton className="h-4 w-16" />}
    </div>
  );
}

/** The plain three-figure row split by thin dividers. */
export function StatRowSkeleton() {
  return (
    <div className="grid grid-cols-3 divide-x divide-border px-1 py-1">
      {[0, 1, 2].map((i) => (
        <div key={i} className="px-4 first:pl-0 last:pr-0">
          <div className="py-[3px]">
            <Skeleton className="h-[13px] w-12" />
          </div>
          <div className="mt-0.5 py-1">
            <Skeleton className="h-5 w-16" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** CategorySpend: heading, colour strip, then share rows. */
export function CategorySpendSkeleton({ titleWidth = "w-44", rows = 5 }: { titleWidth?: string; rows?: number }) {
  return (
    <section>
      <SectionTitleSkeleton width={titleWidth} className="mb-3" />
      <Skeleton className="mx-1 mb-1 h-2.5 rounded-[3px]" />
      <ul className="divide-y divide-border px-1">
        {Array.from({ length: rows }, (_, i) => (
          <li key={i} className="grid grid-cols-[0.625rem_minmax(0,1fr)_auto_5.5rem] items-center gap-2.5 py-3">
            <Skeleton className="size-2.5 rounded-[3px]" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3 w-7" />
            <Skeleton className="ml-auto h-4 w-16" />
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * A rounded card list of rows with a category icon. `check` adds the paid ring on the left,
 * `reorder` the up/down arrows on the right, `subline` the small second line, `amount` the figure.
 */
export function RowListSkeleton({
  rows,
  check = false,
  reorder = false,
  subline = true,
  amount = true,
  className,
}: {
  rows: number;
  check?: boolean;
  reorder?: boolean;
  subline?: boolean;
  amount?: boolean;
  className?: string;
}) {
  const nameWidths = ["w-32", "w-24", "w-36", "w-28", "w-20", "w-32"];
  return (
    <ul className={cn("rounded-3xl bg-card p-1.5 ring-1 ring-border", className)}>
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className={cn("flex items-center gap-3 py-2.5", reorder ? "pr-2 pl-3" : "px-3")}>
          {check && <Skeleton className="size-5.5 shrink-0 rounded-full" />}
          <Skeleton className="size-9 shrink-0 rounded-xl" />
          <span className="min-w-0 flex-1">
            <Skeleton className={cn("h-4", nameWidths[i % nameWidths.length])} />
            {subline && <Skeleton className="mt-1 h-3 w-20" />}
          </span>
          {amount && (
            <span className="flex shrink-0 flex-col items-end">
              <Skeleton className="h-4 w-14" />
              {check && <Skeleton className="mt-1 h-3 w-10" />}
            </span>
          )}
          {reorder && (
            <span className="-ml-1 flex w-4.5 shrink-0 flex-col items-center gap-2 py-0.5">
              <Skeleton className="size-3 rounded-sm" />
              <Skeleton className="size-3 rounded-sm" />
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

/** An outline pill button (h-11, full width). */
export function PillButtonSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("flex h-11 w-full items-center justify-center rounded-full ring-1 ring-border", className)}>
      <Skeleton className="h-4 w-36" />
    </div>
  );
}

/** The small muted label above a card (`.eyebrow`, 19px line). */
export function EyebrowSkeleton({ width }: { width: string }) {
  return (
    <div className="mb-2 px-1 py-[3px]">
      <Skeleton className={cn("h-[13px]", width)} />
    </div>
  );
}

/* ---------- Pages ---------- */

export function MonthSkeleton() {
  return (
    <div className="mx-auto w-full max-w-xl px-4 pt-4 lg:max-w-5xl lg:px-8 lg:pt-8" aria-busy aria-label="Loading month">
      <header className="mb-4 flex items-center justify-between">
        <div className="size-10 rounded-full bg-card ring-1 ring-border" />
        <Skeleton className="h-7 w-36 rounded-full" />
        <div className="size-10 rounded-full bg-card ring-1 ring-border" />
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-x-12">
        <div className="flex min-w-0 flex-col gap-4">
          <HeroCardSkeleton>
            <HeroPairSkeleton className="mt-5" />
            <div className="mt-4 h-1 rounded-full bg-white/10" />
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <div className="h-11 rounded-full bg-white/10" />
              <div className="h-11 rounded-full bg-white/8 ring-1 ring-white/10" />
            </div>
          </HeroCardSkeleton>

          <section>
            <SectionTitleSkeleton width="w-20" className="mb-2" />
            <RowListSkeleton rows={3} check />
          </section>
          <section>
            <SectionTitleSkeleton width="w-14" className="mb-2" />
            <RowListSkeleton rows={4} check />
          </section>
        </div>

        <aside className="flex min-w-0 flex-col gap-4">
          <StatRowSkeleton />
          <CategorySpendSkeleton />
        </aside>
      </div>
    </div>
  );
}

export function BillsSkeleton() {
  return (
    <div className="mx-auto w-full max-w-xl px-4 pt-4 lg:max-w-2xl lg:pt-8" aria-busy aria-label="Loading bills">
      <PageHeaderSkeleton titleWidth="w-36" subtitleWidth="w-72 max-w-full" />
      <RowListSkeleton rows={6} reorder className="mb-4" />
      <PillButtonSkeleton className="mb-6" />
    </div>
  );
}

export function SettingsSkeleton() {
  return (
    <div className="mx-auto w-full max-w-xl px-4 pt-4 lg:max-w-2xl lg:pt-8" aria-busy aria-label="Loading settings">
      <PageHeaderSkeleton titleWidth="w-28" />
      <EyebrowSkeleton width="w-20" />
      <RowListSkeleton rows={10} reorder subline={false} amount={false} className="mb-3" />
      <PillButtonSkeleton className="mb-8" />
      <EyebrowSkeleton width="w-16" />
      <div className="flex items-center justify-between rounded-3xl bg-card px-5 py-4 ring-1 ring-border">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-7 w-22 rounded-lg" />
      </div>
      <Skeleton className="mx-auto mt-10 mb-8 h-3 w-60" />
    </div>
  );
}

/**
 * A bar chart placeholder: a y-axis gutter, bars on a baseline, and month labels below.
 * `group` bars sit side by side in each month; `narrow` caps them like the stacked chart.
 */
function BarsSkeleton({ className, group = 1, narrow = false }: { className: string; group?: number; narrow?: boolean }) {
  const heights = [55, 58, 60, 62, 64, 95, 55, 58, 55, 55, 95, 55];
  const ratios = [1, 0.45, 0.6];
  return (
    <div className={cn("flex flex-col", className)} aria-hidden>
      <div className="flex min-h-0 flex-1">
        <div className="flex w-8 shrink-0 flex-col items-end justify-between pr-2 pb-1">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-2.5 w-4" />
          ))}
        </div>
        <div className="flex flex-1 items-end justify-around gap-2 border-b border-border">
          {heights.map((h, i) => (
            <div key={i} className={cn("flex h-full flex-1 items-end justify-center gap-0.5", narrow && "max-w-6")}>
              {Array.from({ length: group }, (_, j) => (
                <Skeleton
                  key={j}
                  className="flex-1 rounded-b-none rounded-t-[3px]"
                  style={{ height: `${h * ratios[j % ratios.length]}%` }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="flex justify-around gap-2 pt-1.5 pl-8">
        {heights.map((_, i) => (
          <div key={i} className="flex flex-1 justify-center">
            <Skeleton className="h-2.5 w-5" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ChartsSkeleton() {
  return (
    <div className="mx-auto w-full max-w-xl px-4 pt-4 lg:max-w-5xl lg:px-8 lg:pt-8" aria-busy aria-label="Loading charts">
      <PageHeaderSkeleton titleWidth="w-24" subtitleWidth="w-32">
        <div className="flex gap-1 rounded-full bg-card p-1 ring-1 ring-border">
          <Skeleton className="h-7 w-14 rounded-full" />
          <Skeleton className="h-7 w-14 rounded-full bg-primary/40" />
        </div>
      </PageHeaderSkeleton>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-x-12">
        <section className="min-w-0 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between gap-4 px-1">
            <Skeleton className="my-0.5 h-6 w-44" />
            <div className="flex gap-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-3 w-12" />
              ))}
            </div>
          </div>
          <BarsSkeleton className="h-60 lg:h-72" group={3} />
        </section>

        <div className="flex min-w-0 flex-col gap-8">
          <HeroCardSkeleton>
            <div className="mt-4 flex h-32 flex-col justify-end">
              <div className="h-24 animate-pulse rounded-t-xl bg-linear-to-b from-white/8 to-transparent" />
              <div className="mt-1.5 flex justify-between">
                {Array.from({ length: 12 }, (_, i) => (
                  <HeroBar key={i} className="h-2.5 w-5 bg-white/8" />
                ))}
              </div>
            </div>
            <HeroPairSkeleton className="mt-4" />
          </HeroCardSkeleton>
          <section>
            <div className="mb-3 flex items-center justify-between gap-4 px-1">
              <Skeleton className="my-0.5 h-6 w-40 shrink-0" />
              <Skeleton className="h-3 w-full max-w-80" />
            </div>
            <BarsSkeleton className="h-[26rem] lg:h-[30rem]" narrow />
          </section>
        </div>

        <aside className="flex min-w-0 flex-col gap-8">
          <StatRowSkeleton />
          <CategorySpendSkeleton titleWidth="w-36" rows={9} />
        </aside>
      </div>
    </div>
  );
}
