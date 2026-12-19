"use client";

import { useId } from "react";
import type { Category } from "@/lib/dal/types";
import { CREDIT_UNTRACKED } from "@/lib/domain/charts";
import { formatEUR } from "@/lib/domain/money";
import { Money } from "@/components/money";

export const UNTRACKED_COLOR = "#5f5d59";
const pct = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 0 });

/** Show spending shares as a compact strip or individual bars. */
export function CategorySpend({
  compact = false,
  byCategory,
  catById,
  title = "Spending by category",
  emptyText = "Nothing spent yet.",
}: {
  compact?: boolean;
  byCategory: Record<string, number>;
  catById: Map<string, Category>;
  title?: string;
  emptyText?: string;
}) {
  const rows = Object.entries(byCategory)
    .filter(([, c]) => c > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([key, cents]) => {
      const cat = catById.get(key);
      return {
        key,
        cents,
        label: key === CREDIT_UNTRACKED ? "Card, untracked" : (cat?.name ?? "Other"),
        color: key === CREDIT_UNTRACKED ? UNTRACKED_COLOR : (cat?.color ?? "#8e8c87"),
      };
    });
  const total = rows.reduce((a, r) => a + r.cents, 0);
  const headingId = useId();

  return (
    <section aria-labelledby={headingId}>
      <div className="mb-3 flex items-baseline justify-between px-1">
        <h2 id={headingId} className="text-lg font-semibold tracking-tight">
          {title}
        </h2>
        {total > 0 && <span className="tabular text-sm text-muted-foreground"><Money value={formatEUR(total)} /></span>}
      </div>
      {rows.length === 0 ? (
        <p className="px-1 text-sm text-muted-foreground">{emptyText}</p>
      ) : compact ? (
        <>
          <div className="mx-1 mb-1 flex h-2.5 gap-0.5" aria-hidden>
            {rows.map((r) => (
              <span
                key={r.key}
                className="min-w-1 rounded-[3px]"
                style={{ flexGrow: r.cents, flexBasis: 0, backgroundColor: r.color }}
              />
            ))}
          </div>
          <ul className="divide-y divide-border px-1">
            {rows.map((r) => (
              <li key={r.key} className="grid grid-cols-[0.625rem_minmax(0,1fr)_auto_5.5rem] items-center gap-2.5 py-2.5 text-sm">
                <span className="size-2.5 rounded-[3px]" style={{ backgroundColor: r.color }} aria-hidden />
                <span className="truncate">{r.label}</span>
                <span className="tabular text-xs text-muted-foreground">{pct.format(r.cents / total)}</span>
                <span className="tabular text-right font-semibold"><Money value={formatEUR(r.cents)} /></span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <ul className="space-y-4 px-1">
          {rows.map((r) => (
            <li key={r.key} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-baseline gap-x-3 gap-y-2 text-sm">
              <span className="truncate">{r.label}</span>
              <span className="tabular text-xs text-muted-foreground">{pct.format(r.cents / total)}</span>
              <span className="tabular font-semibold"><Money value={formatEUR(r.cents)} /></span>
              <span className="col-span-full h-1.5 overflow-hidden rounded-full bg-accent" aria-hidden>
                <span className="block h-full min-w-0.5 rounded-full" style={{ width: `${100 * r.cents / total}%`, backgroundColor: r.color }} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
