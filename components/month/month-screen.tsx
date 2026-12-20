"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useOptimistic, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { withToast } from "@/lib/action-toast";
import { ChevronDown, ChevronLeft, ChevronRight, Lock, LockOpen, Plus, TriangleAlert, Wallet } from "lucide-react";
import type { Bill, Category, Item, Month, NameMemory } from "@/lib/dal/types";
import { monthTotals } from "@/lib/domain/totals";
import { yearSeries } from "@/lib/domain/charts";
import { addMonths, compareYm, monthName, monthShort, shortDate, ymKey, type YM } from "@/lib/domain/dates";
import { collectionDate } from "@/lib/domain/billing";
import { isLockedMonth, isMonthReadOnly, UNLOCKED_MONTH_COOKIE } from "@/lib/domain/lock";
import { formatEUR, formatEURWhole } from "@/lib/domain/money";
import { reestimateCreditBill, setPaid } from "@/lib/actions/items";
import { PaidCheck } from "./paid-check";
import { CategoryGlyph, CategoryIcon } from "./category-badge";
import { ItemSheet, type ItemSheetTarget } from "./item-sheet";
import { MonthPicker } from "./month-picker";
import { IncomeSheet } from "./income-sheet";
import { cn } from "@/lib/utils";
import { CategorySpend } from "@/components/category-spend";
import { ADD_ITEM_EVENT } from "@/components/app-nav";
import { Money } from "@/components/money";

type OptimisticAction =
  | { type: "paid"; id: string; paid: boolean }
  | { type: "upsert"; item: Item }
  | { type: "remove"; id: string };

function reduce(items: Item[], a: OptimisticAction): Item[] {
  switch (a.type) {
    case "paid":
      return items.map((it) => (it.id === a.id ? { ...it, paid: a.paid } : it));
    case "upsert":
      return items.some((it) => it.id === a.item.id)
        ? items.map((it) => (it.id === a.item.id ? a.item : it))
        : [...items, a.item];
    case "remove":
      return items.filter((it) => it.id !== a.id && it.parentItemId !== a.id);
  }
}

/** Tells Server Actions which locked month (if any) the user unlocked. Expires on its own after 30 minutes. */
function writeUnlockedCookie(key: string | null) {
  document.cookie = key
    ? `${UNLOCKED_MONTH_COOKIE}=${key}; path=/; max-age=1800; samesite=lax`
    : `${UNLOCKED_MONTH_COOKIE}=; path=/; max-age=0; samesite=lax`;
}

export type MonthScreenProps = {
  month: Month;
  categories: Category[];
  bills: Bill[];
  names: NameMemory[];
  today: string;
  isCurrent: boolean;
  current: YM;
  /** Earliest year with a month, for the month picker. */
  firstYear: number;
  /** ymKeys of months that have items. */
  monthsWithItems: string[];
};

export function MonthScreen({
  month,
  categories,
  bills,
  names,
  today,
  isCurrent,
  current,
  firstYear,
  monthsWithItems,
}: MonthScreenProps) {
  const [items, applyOptimistic] = useOptimistic(month.items, reduce);
  const [, startTransition] = useTransition();
  const [sheet, setSheet] = useState<ItemSheetTarget | null>(null);
  const [incomeOpen, setIncomeOpen] = useState(false);

  // A future month's carry-over is only a forecast; it can be left out to see the month on its own.
  const upcoming = compareYm(month, current) > 0;
  const [skipCarryKey, setSkipCarryKey] = useState<string | null>(null);
  if (skipCarryKey !== null && skipCarryKey !== month.key) setSkipCarryKey(null);
  const skipCarry = upcoming && skipCarryKey === month.key;
  const toggleCarry = () => setSkipCarryKey(skipCarry ? null : month.key);

  // Months before last month are locked; one can be unlocked while you're on it.
  const [unlockedKey, setUnlockedKey] = useState<string | null>(null);
  if (unlockedKey !== null && unlockedKey !== month.key) setUnlockedKey(null);
  const locked = isLockedMonth(month, today);
  const readOnly = locked && unlockedKey !== month.key;
  const isReadOnly = useCallback((ym: YM) => isMonthReadOnly(ym, today, unlockedKey), [today, unlockedKey]);
  // Leaving the month (or the page) locks it again.
  useEffect(() => {
    writeUnlockedCookie(null);
    return () => writeUnlockedCookie(null);
  }, [month.key]);
  const monthLabel = `${monthName(month.month)} ${month.year}`;
  const unlock = useCallback(() => {
    writeUnlockedCookie(month.key);
    setUnlockedKey(month.key);
    toast.info(`${monthLabel} unlocked`, {
      id: "month-lock",
      description: "It locks again when you leave this month.",
      icon: <LockOpen className="size-4" strokeWidth={2} />,
    });
  }, [month.key, monthLabel]);
  const relock = () => {
    writeUnlockedCookie(null);
    setUnlockedKey(null);
    toast.info(`${monthLabel} locked`, { id: "month-lock", icon: <Lock className="size-4" strokeWidth={2} /> });
  };
  /** Runs `fn` if the month is open; on a locked month asks to unlock it first. */
  const whenOpen = useCallback(
    (fn: () => void) => {
      if (readOnly) {
        toast.warning(`${monthLabel} is locked`, {
          id: "month-locked",
          icon: <Lock className="size-4" strokeWidth={2} />,
          description: "Past months are locked so they don't change by accident.",
          action: {
            label: "Unlock",
            onClick: () => {
              unlock();
              fn();
            },
          },
        });
        return;
      }
      fn();
    },
    [readOnly, monthLabel, unlock],
  );

  // The "+" in the bottom bar opens the add panel (directly, or via /?add=1 from another page).
  useEffect(() => {
    const open = () => whenOpen(() => setSheet({ mode: "add" }));
    window.addEventListener(ADD_ITEM_EVENT, open);
    return () => window.removeEventListener(ADD_ITEM_EVENT, open);
  }, [whenOpen]);
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("add")) return;
    url.searchParams.delete("add");
    window.history.replaceState(null, "", url.pathname + url.search);
    const timer = setTimeout(() => setSheet({ mode: "add" }), 0);
    return () => clearTimeout(timer);
  }, []);

  const catById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const essentialIds = useMemo(() => new Set(categories.filter((c) => c.isEssential).map((c) => c.id)), [categories]);
  const billById = useMemo(() => new Map(bills.map((b) => [b.id, b])), [bills]);

  const totals = useMemo(
    () =>
      monthTotals({
        incomeCents: month.incomeCents,
        savingsCents: month.savingsCents,
        carryCents: skipCarry ? 0 : month.totals.carryCents,
        items,
        essentialCategoryIds: essentialIds,
      }),
    [items, month, essentialIds, skipCarry],
  );

  const { spentByCategory, spentCents } = useMemo(
    () => yearSeries([{ ...month, items, totals }])[0],
    [month, items, totals],
  );

  const { top, paid, unpaid, purchases } = useMemo(() => {
    const purchases = new Map<string, Item[]>();
    const top = items.filter((it) => !it.parentItemId);
    for (const item of items) {
      if (!item.parentItemId) continue;
      const group = purchases.get(item.parentItemId);
      if (group) group.push(item);
      else purchases.set(item.parentItemId, [item]);
    }
    for (const group of purchases.values()) group.sort((a, b) => b.date.localeCompare(a.date));
    const unpaid = top.filter((it) => !it.paid)
      .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
    const paid = top.filter((it) => it.paid)
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
    return { top, paid, unpaid, purchases };
  }, [items]);

  const focusPayment = useRef<string | null>(null);
  useLayoutEffect(() => {
    const id = focusPayment.current;
    if (!id) return;
    focusPayment.current = null;
    document.querySelector<HTMLElement>(`[data-payment="${CSS.escape(id)}"]`)?.focus();
  }, [items]);

  const togglePaid = (it: Item, value: boolean, undo = false) =>
    whenOpen(() =>
      startTransition(async () => {
        const id = `payment-${it.id}`;
        const focused = document.activeElement?.matches(`[data-payment="${CSS.escape(id)}"]:focus-visible`);
        if (focused || undo) focusPayment.current = id;
        applyOptimistic({ type: "paid", id: it.id, paid: value });
        if (!(await withToast(setPaid(it.id, value)))) {
          if (document.activeElement?.getAttribute("data-payment") === id) focusPayment.current = id;
          return;
        }
        const refund = (totals.effective[it.id] ?? 0) < 0;
        const status = refund ? (value ? "received" : "pending") : (value ? "paid" : "unpaid");
        toast.success(`${it.name} marked ${status}`, {
          id,
          action: undo ? undefined : {
            label: "Undo",
            onClick: () => togglePaid(it, !value, true),
          },
        });
      }),
    );
  const reestimate = (it: Item) =>
    whenOpen(() =>
      startTransition(async () => {
        applyOptimistic({ type: "upsert", item: { ...it, isEstimate: true } });
        await withToast(reestimateCreditBill(it.id), "Card bill estimated from purchases");
      }),
    );
  const openSheet = (target: ItemSheetTarget) => whenOpen(() => setSheet(target));
  const openIncome = () => whenOpen(() => setIncomeOpen(true));

  const prev = addMonths(month, -1);
  const next = addMonths(month, 1);
  // List headers show only money going out; money back is left out of them.
  const outgoingCents = (list: Item[]) =>
    list.reduce((acc, it) => acc + Math.max(totals.effective[it.id] ?? 0, 0), 0);
  // Unpaid money back is waiting to come in, so it gets its own list instead of "To pay".
  const toReceive = unpaid.filter((it) => (totals.effective[it.id] ?? 0) < 0);
  const toPay = unpaid.filter((it) => (totals.effective[it.id] ?? 0) >= 0);
  const toReceiveCents = toReceive.reduce((acc, it) => acc - (totals.effective[it.id] ?? 0), 0);
  const paidCents = outgoingCents(paid);
  const moneyBackCents = paid.reduce((acc, it) => acc - Math.min(totals.effective[it.id] ?? 0, 0), 0);

  const renderRow = (it: Item) =>
    it.isCreditBill ? (
      <CreditBillRow
        key={it.id}
        item={it}
        purchases={purchases.get(it.id) ?? []}
        info={totals.credit[it.id]}
        effectiveCents={totals.effective[it.id]}
        catById={catById}
        onToggle={togglePaid}
        onOpen={openSheet}
        onReestimate={reestimate}
      />
    ) : (
      <ItemRow
        key={it.id}
        item={it}
        category={catById.get(it.categoryId)}
        regular={!!it.billId && billById.has(it.billId)}
        onToggle={(v) => togglePaid(it, v)}
        onOpen={() => openSheet({ mode: "edit", item: it, hasChildren: false })}
      />
    );

  return (
    <div className="@container/month mx-auto w-full max-w-xl px-[min(4vw,1rem)] [overflow-wrap:anywhere] pt-4 lg:max-w-5xl lg:px-8 lg:pt-8">
      <header className="mb-4">
        <div className="flex items-center gap-2">
          <h1 className="@container/title min-w-0 flex-1">
            <MonthPicker
              month={{ year: month.year, month: month.month }}
              current={current}
              firstYear={firstYear}
              withItems={new Set(monthsWithItems)}
            />
          </h1>
          {locked && (
            <button
              type="button"
              onClick={readOnly ? unlock : relock}
              aria-label={readOnly ? "Month locked. Unlock to edit" : "Month unlocked. Lock again"}
              title={readOnly ? "Locked. Tap to unlock" : "Unlocked. Tap to lock"}
              className={cn(
                "flex size-[44px] shrink-0 items-center justify-center rounded-full transition-colors hover:bg-accent",
                readOnly ? "text-muted-foreground hover:text-foreground" : "text-signal",
              )}
            >
              {readOnly ? <Lock className="size-4" /> : <LockOpen className="size-4" />}
            </button>
          )}
          <div className="ml-auto flex shrink-0 gap-2">
            <Link
              href={`/month/${ymKey(prev)}`}
              aria-label={monthName(prev.month)}
              className="flex size-[44px] shrink-0 items-center justify-center rounded-full bg-card text-muted-foreground hover:text-foreground"
            >
              <ChevronLeft className="size-5" />
            </Link>
            <Link
              href={`/month/${ymKey(next)}`}
              aria-label={monthName(next.month)}
              className="flex size-[44px] shrink-0 items-center justify-center rounded-full bg-card text-muted-foreground hover:text-foreground"
            >
              <ChevronRight className="size-5" />
            </Link>
          </div>
        </div>
        {!isCurrent && (
          <Link href="/" className="inline-flex min-h-11 items-center text-xs font-medium text-signal">
            Back to this month
          </Link>
        )}
      </header>

      <div className="grid gap-4 @min-[42rem]/month:grid-cols-[minmax(0,1fr)_21.25rem] @min-[42rem]/month:items-start @min-[42rem]/month:gap-x-8">
        <div className="flex min-w-0 flex-col gap-4">
          <BalanceCard
            ended={compareYm(month, current) < 0}
            upcoming={upcoming}
            skipCarry={skipCarry}
            onToggleCarry={toggleCarry}
            locked={locked}
            availableCents={totals.availableNowCents}
            forecastCents={totals.endForecastCents}
            unpaidCount={toPay.length}
            unpaidCents={outgoingCents(toPay)}
            paidCents={paidCents}
            carryCents={month.totals.carryCents}
            incomeCents={totals.incomeCents}
            savingsCents={totals.savingsCents}
            receivedCents={moneyBackCents}
            pendingCents={toReceiveCents}
            onAdd={() => openSheet({ mode: "add" })}
            onIncome={openIncome}
          />

          {top.length === 0 && (
            <p className="rounded-3xl bg-card px-4 py-10 text-center text-sm text-muted-foreground">
              Nothing here yet. Tap <span className="font-semibold text-foreground">Add item</span> to log what you paid.
            </p>
          )}
          {toPay.length > 0 && (
            <ListCard title="To pay" totalCents={outgoingCents(toPay)}>
              {toPay.map(renderRow)}
            </ListCard>
          )}
          {toReceive.length > 0 && (
            <ListCard title="To receive" totalCents={toReceiveCents}>
              {toReceive.map(renderRow)}
            </ListCard>
          )}
          {paid.length > 0 && (
            <ListCard title="Paid" totalCents={paidCents}>
              {paid.map(renderRow)}
            </ListCard>
          )}
        </div>

        <aside className="flex min-w-0 flex-col gap-4 @min-[42rem]/month:sticky @min-[42rem]/month:top-8">
          <div className="grid @min-[17rem]/month:grid-cols-3 @min-[17rem]/month:divide-x divide-border px-1 py-1">
            <Stat label="Income" value={<Money value={formatEURWhole(totals.incomeCents)} />} onClick={openIncome} />
            <Stat label="Savings" value={<Money value={formatEURWhole(totals.savingsCents)} />} onClick={openIncome} />
            <Stat label="Spending" value={<Money value={formatEURWhole(spentCents)} />} />
          </div>
          <CategorySpend compact byCategory={spentByCategory} catById={catById} emptyText="Nothing spent yet this month." />
        </aside>
      </div>

      <ItemSheet
        target={sheet}
        onClose={() => setSheet(null)}
        month={month}
        today={today}
        categories={categories}
        names={names}
        availableCents={totals.availableNowCents}
        forecastCents={totals.endForecastCents}
        isReadOnly={isReadOnly}
        applyOptimistic={(a) => applyOptimistic(a)}
      />
      <IncomeSheet
        open={incomeOpen}
        onOpenChange={setIncomeOpen}
        month={month}
        totals={totals}
        period={upcoming ? "future" : compareYm(month, current) < 0 ? "past" : "current"}
        skipCarry={skipCarry}
      />
    </div>
  );
}

function BalanceCard(props: {
  /** A past month: lead with what it ended with (what carried into the next month). */
  ended: boolean;
  /** A future month: nothing has arrived yet, so the figure is what will be available. */
  upcoming: boolean;
  /** The carry-over is left out of the figures (future months only). */
  skipCarry: boolean;
  onToggleCarry: () => void;
  /** A locked month: its "All paid" €0.00 figure says nothing, so it is hidden. */
  locked: boolean;
  availableCents: number;
  forecastCents: number;
  unpaidCount: number;
  unpaidCents: number;
  paidCents: number;
  carryCents: number;
  incomeCents: number;
  savingsCents: number;
  receivedCents: number;
  pendingCents: number;
  onAdd: () => void;
  onIncome: () => void;
}) {
  const { ended, upcoming, skipCarry, locked, availableCents, forecastCents, unpaidCount, unpaidCents, paidCents, carryCents, incomeCents } = props;
  // A past month's end figure counts its unpaid items as paid, the same figure that carries forward.
  const heroCents = ended ? forecastCents : availableCents;
  const spentTotal = paidCents + unpaidCents;
  const paidPct = spentTotal ? (paidCents / spentTotal) * 100 : 0;
  const percent = (value: number) =>
    value > 0 && value < 1 ? "<1%" : value > 99 && value < 100 ? ">99%" : `${Math.round(value)}%`;
  const balanceLabel = ended ? "Ended with" : upcoming ? "Will be available" : "Available now";
  const calculation: [string, number][] = [
    ["Income", incomeCents],
    ["Carry-over", skipCarry ? 0 : carryCents],
    ["Savings", -props.savingsCents],
    ["Paid", -paidCents],
    ["Money back received", props.receivedCents],
  ];
  if (ended) calculation.push(["To pay", -unpaidCents], ["To receive", props.pendingCents]);
  return (
    <section className="@container/balance rounded-3xl bg-hero p-[min(5vw,1.25rem)] text-hero-foreground shadow-xl shadow-black/20 lg:p-6">
      <div className="flex items-center justify-between text-sm opacity-80">
        <span>{balanceLabel}</span>
        <Wallet className="size-4.5 opacity-80" />
      </div>
      <p className={cn("tabular mt-1 text-[clamp(1.125rem,19cqi,2.6rem)] leading-none font-semibold tracking-tight", heroCents < 0 && "text-signal")}>
        <Money value={formatEUR(heroCents)} />
      </p>
      <details className="group mt-2 text-sm">
        <summary className="flex min-h-11 w-fit cursor-pointer items-center gap-1 font-medium">
          Balance breakdown
          <ChevronDown className="size-4 group-open:rotate-180" />
        </summary>
        {upcoming && carryCents !== 0 && (
          <button
            type="button"
            onClick={props.onToggleCarry}
            className="flex min-h-11 items-center gap-1 underline underline-offset-4"
          >
            {skipCarry ? "Include" : "Exclude"} <Money value={formatEUR(carryCents)} /> carry-over
          </button>
        )}
        <dl className="tabular space-y-1.5 py-2">
          {calculation.map(([label, amount]) => amount !== 0 && (
            <div key={label} className="flex flex-wrap justify-between gap-2">
              <dt className="opacity-80">{label}</dt>
              <dd><Money value={formatEUR(amount)} /></dd>
            </div>
          ))}
          <div className="flex flex-wrap justify-between gap-2 border-t border-white/15 pt-2 font-semibold">
            <dt>{balanceLabel}</dt>
            <dd><Money value={formatEUR(heroCents)} /></dd>
          </div>
        </dl>
      </details>

      <div className="mt-3 grid gap-y-3 @min-[14rem]/balance:grid-cols-2">
        <div className="@min-[14rem]/balance:pr-4">
          <p className="flex items-center gap-1.5 text-xs opacity-70">
            <i className="size-1.5 rounded-full bg-hero-foreground" /> {ended ? "Paid" : "End forecast"}
          </p>
          {ended ? (
            <p className="tabular mt-1 text-xl font-medium"><Money value={formatEUR(paidCents)} /></p>
          ) : (
            <p className={cn("tabular mt-1 text-xl font-semibold", forecastCents < 0 && "text-signal")}><Money value={formatEUR(forecastCents)} /></p>
          )}
        </div>
        {!(locked && unpaidCount === 0) && (
          <div className="@min-[14rem]/balance:border-l border-white/10 @min-[14rem]/balance:pl-4">
            <p className="flex items-center gap-1.5 text-xs opacity-70">
              <i className="size-1.5 rounded-full bg-signal" /> {unpaidCount === 0 ? "All paid" : `${unpaidCount} to pay`}
            </p>
            <p className="tabular mt-1 text-xl font-medium"><Money value={formatEUR(unpaidCents)} /></p>
          </div>
        )}
      </div>

      {props.pendingCents > 0 && (
        <p className="mt-3 flex flex-wrap justify-between gap-2 text-sm">
          <span>To receive · included in {ended ? "closing balance" : "forecast"}</span>
          <span className="tabular">+<Money value={formatEUR(props.pendingCents)} /></span>
        </p>
      )}

      {spentTotal > 0 && (
        <div className="mt-4">
          <p className="mb-1.5 flex flex-wrap justify-between text-xs opacity-80">
            <span>{percent(paidPct)} paid</span>
            <span>{percent(100 - paidPct)} outstanding</span>
          </p>
          <div className="flex h-1 overflow-hidden rounded-full bg-white/10" aria-hidden>
            <span className="h-full bg-bar" style={{ width: `${paidPct}%` }} />
            <span className="h-full flex-1 bg-signal" />
          </div>
        </div>
      )}

      <div className="mt-5 grid @min-[14rem]/balance:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={props.onAdd}
          className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary text-sm font-medium text-primary-foreground transition-transform active:scale-[0.98]"
        >
          <Plus className="size-4" /> Add item
        </button>
        <button
          type="button"
          onClick={props.onIncome}
          className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-white/8 text-sm font-medium transition-colors hover:bg-white/12"
        >
          Income &amp; savings
        </button>
      </div>
    </section>
  );
}

/** One figure in the plain Income / Saved / Spent row (thin dividers, no card). */
function Stat({ label, value, onClick }: { label: string; value: React.ReactNode; onClick?: () => void }) {
  const Comp = onClick ? "button" : "div";
  return (
    <Comp
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className="group px-2 text-left first:pl-0 last:pr-0"
    >
      <span className="eyebrow block">{label}</span>
      <span className="tabular mt-0.5 block text-xl font-semibold tracking-tight transition-colors group-enabled:group-hover:text-primary">
        {value}
      </span>
    </Comp>
  );
}

function ListCard({ title, totalCents, children }: { title: string; totalCents: number; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-2 flex flex-wrap items-baseline justify-between px-1">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        <span className="tabular text-sm text-muted-foreground"><Money value={formatEUR(totalCents)} /></span>
      </div>
      <ul className="rounded-3xl bg-card p-1.5">{children}</ul>
    </section>
  );
}


function RefundSign() {
  return <><span aria-hidden="true">+</span><span className="sr-only">Money back </span></>;
}

/** Refunds are stored as negative expenses but shown as money coming in. */
function Amount({ cents, className }: { cents: number; className?: string }) {
  return (
    <span className={cn("tabular font-semibold", className, cents < 0 && "text-positive")}>
      {cents < 0 && <RefundSign />}
      <Money value={formatEUR(Math.abs(cents))} />
    </span>
  );
}

function ItemRow({
  item,
  category,
  regular,
  onToggle,
  onOpen,
}: {
  item: Item;
  category?: Category;
  regular: boolean;
  onToggle: (paid: boolean) => void;
  onOpen: () => void;
}) {
  return (
    <li className="flex items-center gap-3 rounded-2xl px-3 transition-colors hover:bg-inset">
      <PaidCheck id={`payment-${item.id}`} paid={item.paid} name={item.name} refund={item.amountCents < 0} onChange={onToggle} />
      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-3 @max-[16rem]/month:flex-col @max-[16rem]/month:items-start @max-[16rem]/month:gap-1 py-2.5 text-left">
        <CategoryIcon category={category} />
        <span className="min-w-0 flex-1 @max-[16rem]/month:max-w-full">
          <span className="block truncate text-[15px] leading-tight font-medium">{item.name}</span>
          <span className="block truncate text-xs text-muted-foreground">
            {category?.name ?? "No category"}
          </span>
        </span>
        <span className="shrink-0 text-right">
          <Amount cents={item.amountCents} className={cn(!item.paid && "text-signal")} />
          <span className="block text-xs text-muted-foreground">{regular ? "Monthly" : shortDate(item.date)}</span>
        </span>
      </button>
    </li>
  );
}

function CreditBillRow({
  item,
  purchases,
  info,
  effectiveCents,
  catById,
  onToggle,
  onOpen,
  onReestimate,
}: {
  item: Item;
  purchases: Item[];
  info: { trackedCents: number; untrackedCents: number; overTracked: boolean };
  effectiveCents: number;
  catById: Map<string, Category>;
  onToggle: (it: Item, paid: boolean) => void;
  onOpen: (t: ItemSheetTarget) => void;
  onReestimate: (it: Item) => void;
}) {
  const [open, setOpen] = useState(false);
  const [y, m] = item.date.split("-").map(Number);
  const collected = shortDate(collectionDate(y, m));
  return (
    <li className={cn("rounded-2xl transition-colors", open ? "bg-inset" : "hover:bg-inset")}>
      <div className="flex items-center gap-3 px-3">
        <PaidCheck id={`payment-${item.id}`} paid={item.paid} name={item.name} refund={effectiveCents < 0} onChange={(v) => onToggle(item, v)} />
        <button
          type="button"
          onClick={() => onOpen({ mode: "edit", item, hasChildren: purchases.length > 0 })}
          className="flex min-w-0 flex-1 items-center gap-3 @max-[16rem]/month:flex-col @max-[16rem]/month:items-start @max-[16rem]/month:gap-1 py-2.5 text-left"
        >
          <CategoryIcon category={catById.get(item.categoryId)} />
          <span className="min-w-0 flex-1 @max-[16rem]/month:max-w-full">
            <span className="flex items-center gap-1.5 truncate text-[15px] leading-tight font-medium">
              {item.name}
              {item.isEstimate && (
                <span className="rounded-full bg-signal-soft px-1.5 py-px text-[10px] font-semibold tracking-wide text-signal uppercase">
                  est.
                </span>
              )}
            </span>
            <span className="block truncate text-xs text-muted-foreground">
              Card bill for {monthShort(m === 1 ? 12 : m - 1)}, collected {collected}
            </span>
          </span>
          <Amount cents={effectiveCents} />
        </button>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={open ? "Hide card purchases" : "Show card purchases"}
          className="-mr-1 flex size-[44px] shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-accent"
        >
          <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
        </button>
      </div>
      {open && (
        <ul className="mr-3 mb-2 ml-11 border-l border-border pl-3">
          {purchases.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => onOpen({ mode: "edit", item: p, hasChildren: false })}
                className="flex w-full items-center gap-2 py-1.5 text-left text-sm"
              >
                <CategoryGlyph category={catById.get(p.categoryId)} />
                <span className="min-w-0 flex-1 truncate">
                  {p.name} <span className="text-xs text-muted-foreground">· {shortDate(p.date)}</span>
                </span>
                <span className={cn("tabular font-medium", p.amountCents < 0 && "text-positive")}>
                  {p.amountCents < 0 && <RefundSign />}
                  {formatEUR(Math.abs(p.amountCents))}
                </span>
              </button>
            </li>
          ))}
          <li className="flex items-center gap-2 py-1.5 text-sm text-muted-foreground">
            {info.overTracked ? <TriangleAlert className="size-4 text-signal" /> : <span aria-hidden className="w-4" />}
            <span className="flex-1">{info.overTracked ? "Purchases exceed the statement" : "Untracked"}</span>
            <span className="tabular">{formatEUR(info.untrackedCents)}</span>
          </li>
          {info.overTracked && (
            <li className="flex items-center gap-2 pb-1.5 text-xs text-muted-foreground">
              <span aria-hidden className="w-4" />
              <span className="flex-1">The bill is lower than what you logged on the card.</span>
              <button
                type="button"
                onClick={() => onReestimate(item)}
                className="shrink-0 rounded-full bg-signal-soft px-2.5 py-1 font-semibold text-signal hover:opacity-80"
              >
                Estimate again
              </button>
            </li>
          )}
          {purchases.length === 0 && (
            <li className="pb-1 text-xs text-muted-foreground">
              Add a purchase with “On credit card” switched on to see it here.
            </li>
          )}
        </ul>
      )}
    </li>
  );
}
