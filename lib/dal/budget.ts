import "server-only";

import { cache } from "react";
import { requireUser, type Db } from "./auth";
import type { Bill, Category, IncomeEntry, Item, Month, MonthData, NameMemory } from "./types";
import { chainMonths } from "@/lib/domain/totals";
import { addMonths, compareYm, todayIso, ymKey, ymOfDate, type YM } from "@/lib/domain/dates";
import { fromCents, toCents } from "@/lib/domain/money";
import { monthsToCreate, planNewMonth } from "@/lib/domain/newMonth";

export async function loadCategories(db: Db): Promise<Category[]> {
  const { data, error } = await db.from("categories").select("*").order("sort_order").order("name");
  if (error) throw error;
  return data.map((c) => ({
    id: c.id,
    name: c.name,
    icon: c.icon,
    color: c.color,
    isEssential: c.is_essential,
    sortOrder: c.sort_order,
    archived: c.archived,
  }));
}

export async function loadBills(db: Db): Promise<Bill[]> {
  const { data, error } = await db.from("bills").select("*").order("sort_order").order("name");
  if (error) throw error;
  return data.map((b) => ({
    id: b.id,
    name: b.name,
    defaultAmountCents: toCents(b.default_amount),
    categoryId: b.category_id,
    isCreditCard: b.is_credit_card,
    active: b.active,
    sortOrder: b.sort_order,
  }));
}

async function loadMonthRows(db: Db, year?: number) {
  const query = db
    .from("months")
    .select("*, income_entries(*), items(*)")
    .order("year")
    .order("month");
  const { data, error } = await (year === undefined ? query : query.eq("year", year));
  if (error) throw error;
  return data;
}

function toMonthData(rows: Awaited<ReturnType<typeof loadMonthRows>>, creditBillIds: Set<string>): MonthData[] {
  return rows.map((m) => {
    const items: Item[] = m.items
      .map((it) => ({
        id: it.id,
        monthId: it.month_id,
        name: it.name,
        amountCents: toCents(it.amount),
        categoryId: it.category_id,
        date: it.date,
        paid: it.paid,
        isEstimate: it.is_estimate,
        billId: it.bill_id,
        parentItemId: it.parent_item_id,
        createdAt: it.created_at,
        isCreditBill: !it.parent_item_id && !!it.bill_id && creditBillIds.has(it.bill_id),
      }))
      .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
    const income: IncomeEntry[] = m.income_entries
      .map((e) => ({
        id: e.id,
        label: e.label,
        amountCents: toCents(e.amount),
        isRecurring: e.is_recurring,
        sortOrder: e.sort_order,
      }))
      .sort((a, b) => a.sortOrder - b.sortOrder);
    return {
      id: m.id,
      year: m.year,
      month: m.month,
      savingsCents: toCents(m.savings),
      openingBalanceCents: m.opening_balance === null ? null : toCents(m.opening_balance),
      income,
      incomeCents: income.map((e) => e.amountCents),
      items,
    };
  });
}

export type Budget = {
  categories: Category[];
  bills: Bill[];
  months: Month[];
  byKey: Map<string, Month>;
};

/** Furthest ahead `ensureMonth` will auto-create months (matches MonthPicker's next-year horizon). */
export const MAX_FUTURE_MONTHS = 24;

// Charts use income, savings and spending only. Carry-over affects balances alone.
export async function getChartData(requested: number, current: YM) {
  const { supabase } = await requireUser();
  const initialYear =
    Number.isInteger(requested) && requested >= 2000 && requested <= current.year ? requested : current.year;
  const [yearsRes, categories, bills, initialRows] = await Promise.all([
    supabase.from("months").select("year").lte("year", current.year),
    loadCategories(supabase),
    loadBills(supabase),
    loadMonthRows(supabase, initialYear),
  ]);
  if (yearsRes.error) throw yearsRes.error;
  const years = [...new Set([...yearsRes.data.map((m) => m.year), current.year])].sort((a, b) => a - b);
  const year = years.includes(requested) ? requested : current.year;
  const rows = year === initialYear ? initialRows : await loadMonthRows(supabase, year);
  const creditIds = new Set(bills.filter((b) => b.isCreditCard).map((b) => b.id));
  const essentials = new Set(categories.filter((c) => c.isEssential).map((c) => c.id));
  const elapsed = rows.filter(
    (m) =>
      (year < current.year || m.month <= current.month) &&
      (m.items.length > 0 || m.income_entries.length > 0 || toCents(m.savings) !== 0),
  );
  return { categories, years, year, months: chainMonths(toMonthData(elapsed, creditIds), essentials) };
}

/** Loads everything for the logged-in user, with carry-over chained across all months. */
export async function loadBudget(supabase: Db): Promise<Budget> {
  // One round trip: the months don't depend on the other two until they're mapped.
  const [categories, bills, monthRows] = await Promise.all([
    loadCategories(supabase),
    loadBills(supabase),
    loadMonthRows(supabase),
  ]);
  const creditBillIds = new Set(bills.filter((b) => b.isCreditCard).map((b) => b.id));
  const monthData = toMonthData(monthRows, creditBillIds);
  const essentials = new Set(categories.filter((c) => c.isEssential).map((c) => c.id));
  const months = chainMonths(monthData, essentials);
  return { categories, bills, months, byKey: new Map(months.map((m) => [m.key, m])) };
}

/** Everything for the logged-in user, with carry-over chained across all months. Memoised per request. */
export const getBudget = cache(async (): Promise<Budget> => {
  const { supabase } = await requireUser();
  return loadBudget(supabase);
});

/**
 * Makes sure `target` exists, creating any months in between. Safe to call repeatedly:
 * a concurrent duplicate insert is ignored thanks to the unique (user, year, month) constraint.
 * Returns the id of the target month.
 */
export async function ensureMonth(target: YM): Promise<string> {
  const { supabase } = await requireUser();
  const maxAllowed = addMonths(ymOfDate(todayIso()), MAX_FUTURE_MONTHS);
  if (compareYm(target, maxAllowed) > 0) {
    throw new Error("That date is too far in the future.");
  }

  const existingMonth = await supabase
    .from("months")
    .select("id")
    .eq("year", target.year)
    .eq("month", target.month)
    .maybeSingle();
  if (existingMonth.error) throw existingMonth.error;
  if (existingMonth.data) return existingMonth.data.id;

  const [{ data: all, error }, bills] = await Promise.all([
    supabase.from("months").select("id, year, month, savings, income_entries(label, amount, is_recurring)"),
    loadBills(supabase),
  ]);
  if (error) throw error;

  const existing = all.map((m) => ({ year: m.year, month: m.month }));
  const toCreate = monthsToCreate(existing, target);
  const beforeAll = existing.length > 0 && existing.every((m) => compareYm(target, m) < 0);

  const latestBefore = all
    .filter((m) => compareYm(m, target) < 0)
    .sort(compareYm)
    .at(-1);
  let prev = latestBefore
    ? {
        savingsCents: toCents(latestBefore.savings),
        income: latestBefore.income_entries.map((e) => ({
          label: e.label,
          amountCents: toCents(e.amount),
          isRecurring: e.is_recurring,
        })),
      }
    : null;

  let targetId: string | null = null;
  for (const ym of toCreate) {
    // An older month before all existing data starts empty and doesn't take bills.
    const plan = planNewMonth(ym, prev, beforeAll ? [] : bills);
    const inserted = await supabase
      .from("months")
      .upsert(
        { year: ym.year, month: ym.month, savings: fromCents(plan.savingsCents) },
        { onConflict: "user_id,year,month", ignoreDuplicates: true },
      )
      .select("id");
    if (inserted.error) throw inserted.error;
    const monthId = inserted.data[0]?.id;

    if (monthId) {
      if (plan.income.length) {
        const r = await supabase.from("income_entries").insert(
          plan.income.map((l, i) => ({
            month_id: monthId,
            label: l.label,
            amount: fromCents(l.amountCents),
            is_recurring: l.isRecurring,
            sort_order: i,
          })),
        );
        if (r.error) throw r.error;
      }
      if (plan.items.length) {
        const r = await supabase.from("items").insert(
          plan.items.map((it) => ({
            month_id: monthId,
            name: it.name,
            amount: fromCents(it.amountCents),
            category_id: it.categoryId,
            date: it.date,
            paid: it.paid,
            is_estimate: it.isEstimate,
            bill_id: it.billId,
          })),
        );
        if (r.error) throw r.error;
      }
    }
    if (ymKey(ym) === ymKey(target)) targetId = monthId ?? null;
    prev = { savingsCents: plan.savingsCents, income: plan.income };
  }

  if (targetId) return targetId;
  // Someone else created it concurrently.
  const again = await supabase
    .from("months")
    .select("id")
    .eq("year", target.year)
    .eq("month", target.month)
    .single();
  if (again.error) throw again.error;
  return again.data.id;
}

/** Item names used before, most recent first, derived from already-loaded months without an extra DB query. */
export function deriveNameMemory(months: Month[]): NameMemory[] {
  const all = months.flatMap((m) => m.items);
  all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const seen = new Set<string>();
  const out: NameMemory[] = [];
  for (const it of all) {
    const trimmed = it.name.trim();
    const key = trimmed.toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push({ name: trimmed, categoryId: it.categoryId, amountCents: it.amountCents });
  }
  return out;
}
