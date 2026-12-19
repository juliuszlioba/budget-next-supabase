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

/** The dark hero card: label, big figure, optional note slot, then whatever `children` add below. */
export function HeroCardSkeleton({
  className,
  note = <HeroBar className="mt-2 h-4 w-44 bg-white/8" />,
  children,
}: {
  className?: string;
  note?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <section className={cn("rounded-3xl bg-hero p-5 shadow-xl shadow-black/20 lg:p-6", className)}>
      <HeroBar className="h-5 w-28" />
      <HeroBar className="mt-1 h-[2.6rem] w-52 max-w-full rounded-lg" />
      {note}
      {children}
    </section>
  );
}

/** The two side-by-side figures at the bottom of a hero card. */
export function HeroPairSkeleton({ className, responsive = false }: { className?: string; responsive?: boolean }) {
  return (
    <div className={cn("grid gap-y-3", responsive ? "@min-[14rem]/balance:grid-cols-2" : "grid-cols-2", className)}>
      <div className={responsive ? "@min-[14rem]/balance:pr-4" : "pr-4"}>
        <HeroBar className="h-4 w-24 bg-white/8" />
        <HeroBar className="mt-1 h-7 w-28" />
      </div>
      <div
        className={
          responsive
            ? "@min-[14rem]/balance:border-l border-white/10 @min-[14rem]/balance:pl-4"
            : "border-l border-white/10 pl-4"
        }
      >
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
      <div className="min-w-0">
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
export function StatRowSkeleton({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={cn(
        "grid divide-border px-1 py-1",
        compact ? "@min-[17rem]/month:grid-cols-3 @min-[17rem]/month:divide-x" : "grid-cols-3 divide-x",
      )}
    >
      {[0, 1, 2].map((i) => (
        <div key={i} className={cn(compact ? "px-2" : "px-4", "first:pl-0 last:pr-0")}>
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

/** CategorySpend (compact): heading, colour strip, then share rows. */
function CompactCategorySpendSkeleton({ titleWidth = "w-44", rows = 5 }: { titleWidth?: string; rows?: number }) {
  return (
    <section>
      <SectionTitleSkeleton width={titleWidth} className="mb-3" />
      <Skeleton className="mx-1 mb-1 h-2.5 rounded-[3px]" />
      <ul className="divide-y divide-border px-1">
        {Array.from({ length: rows }, (_, i) => (
          <li key={i} className="grid grid-cols-[0.625rem_minmax(0,1fr)_auto_5.5rem] items-center gap-2.5 py-2.5">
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

/** CategorySpend: heading and share bars. */
export function CategorySpendSkeleton({ titleWidth = "w-44", rows = 5 }: { titleWidth?: string; rows?: number }) {
  return (
    <section>
      <SectionTitleSkeleton width={titleWidth} className="mb-3" />
      <ul className="space-y-4 px-1">
        {Array.from({ length: rows }, (_, i) => (
          <li key={i} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-baseline gap-x-3 gap-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3 w-7" />
            <Skeleton className="ml-auto h-4 w-16" />
            <Skeleton className="col-span-full h-1.5 rounded-full" />
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * A rounded card list of rows with a category icon. `check` adds the paid ring on the left,
 * `subline` the small second line, `amount` the figure.
 */
export function RowListSkeleton({
  rows,
  check = false,
  subline = true,
  amount = true,
  className,
}: {
  rows: number;
  check?: boolean;
  subline?: boolean;
  amount?: boolean;
  className?: string;
}) {
  const nameWidths = ["w-32", "w-24", "w-36", "w-28", "w-20", "w-32"];
  return (
    <ul className={cn("rounded-3xl bg-card p-1.5", className)}>
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="flex items-center gap-3 px-3 py-2.5">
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
        </li>
      ))}
    </ul>
  );
}

/** An outline pill button (h-11, full width). */
export function PillButtonSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("flex h-11 w-full items-center justify-center rounded-full border border-border", className)}>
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
    <div
      className="@container/month mx-auto w-full max-w-xl px-[min(4vw,1rem)] pt-4 lg:max-w-5xl lg:px-8 lg:pt-8"
      aria-busy
      aria-label="Loading month"
    >
      <header className="mb-4 flex items-center gap-2">
        <div className="flex min-h-11 min-w-0 flex-1 items-center">
          <Skeleton className="h-7 w-40 rounded-full" />
        </div>
        <div className="ml-auto flex shrink-0 gap-2">
          <div className="size-[44px] rounded-full bg-card" />
          <div className="size-[44px] rounded-full bg-card" />
        </div>
      </header>

      <div className="grid gap-4 @min-[42rem]/month:grid-cols-[minmax(0,1fr)_21.25rem] @min-[42rem]/month:items-start @min-[42rem]/month:gap-x-8">
        <div className="flex min-w-0 flex-col gap-4">
          <HeroCardSkeleton
            className="@container/balance p-[min(5vw,1.25rem)] lg:p-6"
            note={
              <div className="mt-2 flex min-h-11 items-center">
                <HeroBar className="h-4 w-36 bg-white/8" />
              </div>
            }
          >
            <HeroPairSkeleton responsive className="mt-3" />
            <div className="mt-4">
              <div className="mb-1.5 flex justify-between">
                <HeroBar className="h-3.5 w-14 bg-white/8" />
                <HeroBar className="h-3.5 w-24 bg-white/8" />
              </div>
              <div className="h-1 rounded-full bg-white/10" />
            </div>
            <div className="mt-5 grid gap-2.5 @min-[14rem]/balance:grid-cols-2">
              <div className="h-11 rounded-full bg-white/10" />
              <div className="h-11 rounded-full bg-white/8" />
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

        <aside className="flex min-w-0 flex-col gap-4 @min-[42rem]/month:sticky @min-[42rem]/month:top-8">
          <StatRowSkeleton compact />
          <CompactCategorySpendSkeleton />
        </aside>
      </div>
    </div>
  );
}

export function BillsSkeleton() {
  return (
    <div className="mx-auto w-full max-w-xl px-4 pt-4 lg:max-w-2xl lg:pt-8" aria-busy aria-label="Loading bills">
      <PageHeaderSkeleton titleWidth="w-36" subtitleWidth="w-72 max-w-full">
        <Skeleton className="h-11 w-22 shrink-0 rounded-full" />
      </PageHeaderSkeleton>
      <RowListSkeleton rows={8} className="mb-4" />
      <PillButtonSkeleton className="mb-6" />
    </div>
  );
}

export function SettingsSkeleton() {
  return (
    <div className="mx-auto w-full max-w-xl px-4 pt-4 lg:max-w-2xl lg:pt-8" aria-busy aria-label="Loading settings">
      <PageHeaderSkeleton titleWidth="w-28" />
      <div className="mb-2 flex items-center justify-between px-1">
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-11 w-22 rounded-full" />
      </div>
      <RowListSkeleton rows={10} subline={false} amount={false} className="mb-3" />
      <PillButtonSkeleton className="mb-8" />
      <EyebrowSkeleton width="w-16" />
      <div className="flex items-center justify-between rounded-3xl bg-card px-5 py-4">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-7 w-22 rounded-lg" />
      </div>
      <Skeleton className="mx-auto mt-10 mb-8 h-3.5 w-60" />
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
        <div className="flex w-10 shrink-0 flex-col items-end justify-between pr-2 pb-1">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-2.5 w-6" />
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
      <div className="flex justify-around gap-2 pt-1.5 pl-10">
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
        <div className="flex h-11 w-24 shrink-0 items-center justify-between rounded-full bg-card px-4">
          <Skeleton className="h-4 w-10" />
          <Skeleton className="size-3.5 rounded-sm" />
        </div>
      </PageHeaderSkeleton>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-x-12">
        <section className="min-w-0 lg:col-span-2">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 px-1">
            <Skeleton className="my-0.5 h-6 w-44" />
            <div className="flex gap-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-3.5 w-14" />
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
            <SectionTitleSkeleton width="w-40" aside={false} className="mb-3" />
            <Skeleton className="mb-4 h-4 w-80 max-w-full" />
            <BarsSkeleton className="h-[26rem] lg:h-[30rem]" narrow />
          </section>
        </div>

        <aside className="flex min-w-0 flex-col gap-8 lg:sticky lg:top-8">
          <StatRowSkeleton />
          <Skeleton className="h-3.5 w-56" />
          <CategorySpendSkeleton titleWidth="w-36" rows={8} />
        </aside>
      </div>
    </div>
  );
}
