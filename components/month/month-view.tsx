import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/dal/auth";
import { deriveNameMemory, ensureMonth, getBudget, loadBudget, MAX_FUTURE_MONTHS } from "@/lib/dal/budget";
import type { Month } from "@/lib/dal/types";
import { addMonths, compareYm, parseYm, todayIso, ymKey, ymOfDate } from "@/lib/domain/dates";
import { monthTotals } from "@/lib/domain/totals";
import { MonthScreen } from "./month-screen";

/**
 * Loads (creating if needed for current/upcoming months) a month and renders it.
 * `ym` is "YYYY-MM", or null for the current month.
 * Past months without stored data render virtually without writing empty rows to Postgres.
 * The read-only demo never creates months: outside its data it goes to the nearest month it has.
 */
export async function MonthView({ ym }: { ym: string | null }) {
  const { isDemo, supabase } = await requireUser();
  const today = todayIso();
  const current = ymOfDate(today);
  const target = ym === null ? current : parseYm(ym);
  if (!target) notFound();

  const targetKey = ymKey(target);
  let budget = await getBudget();
  let month = budget.byKey.get(targetKey);

  if (!month) {
    if (isDemo) {
      const nearest = budget.months.length
        ? compareYm(target, budget.months[0]) < 0
          ? budget.months[0]
          : budget.months.at(-1)!
        : null;
      if (nearest) redirect(`/month/${nearest.key}`);
      notFound();
    }

    if (compareYm(target, current) < 0) {
      // Virtual empty past month: avoids creating empty DB rows just from browsing history.
      const prevMonth = budget.byKey.get(ymKey(addMonths(target, -1)));
      const carryCents = prevMonth ? prevMonth.totals.endForecastCents : 0;
      const essentials = new Set(budget.categories.filter((c) => c.isEssential).map((c) => c.id));
      month = {
        id: "",
        year: target.year,
        month: target.month,
        key: targetKey,
        savingsCents: 0,
        openingBalanceCents: null,
        income: [],
        incomeCents: [],
        items: [],
        totals: monthTotals({
          incomeCents: [],
          savingsCents: 0,
          carryCents,
          items: [],
          essentialCategoryIds: essentials,
        }),
      } satisfies Month;
    } else {
      if (compareYm(target, addMonths(current, MAX_FUTURE_MONTHS)) > 0) notFound();
      await ensureMonth(target);
      budget = await loadBudget(supabase);
      month = budget.byKey.get(targetKey);
      if (!month) notFound();
    }
  }

  const { categories, bills, months } = budget;
  const names = deriveNameMemory(months);

  return (
    <MonthScreen
      month={month}
      categories={categories}
      bills={bills}
      names={names}
      today={today}
      isCurrent={targetKey === ymKey(current)}
      current={current}
      firstYear={months.reduce((y, m) => Math.min(y, m.year), current.year)}
      monthsWithItems={months.filter((m) => m.items.length > 0).map((m) => m.key)}
    />
  );
}
