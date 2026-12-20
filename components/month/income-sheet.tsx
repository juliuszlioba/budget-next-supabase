"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { withToast } from "@/lib/action-toast";
import { Plus, Trash2 } from "lucide-react";
import type { Month } from "@/lib/dal/types";
import { updateMonthMeta } from "@/lib/actions/items";
import { formatEUR, formatPlain, parseBudgetEntry } from "@/lib/domain/money";
import { addMonths, monthName } from "@/lib/domain/dates";
import { EditorSheet, useEditorGuard } from "@/components/editor-sheet";
import { SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useIsDesktop } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { Money } from "@/components/money";

type Line = { key: number; label: string; amount: string; isRecurring: boolean };

const plain = (c: number) => formatPlain(c).replace(/,/g, "");

const maxSources = 20;
const amountHint = "Use up to two decimals, for example €1,234.50. Maximum €999,999.99.";

type BudgetPreview = {
  month: Month;
  totals: Month["totals"];
  period: "past" | "current" | "future";
  skipCarry: boolean;
};

export function IncomeSheet({
  open,
  onOpenChange,
  ...preview
}: BudgetPreview & {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const isDesktop = useIsDesktop();
  return (
    <EditorSheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={isDesktop ? "right" : "bottom"}
        className={cn(
          "gap-0 overflow-y-auto overscroll-contain scroll-pt-24",
          isDesktop ? "data-[side=right]:w-[434px] bg-card data-[side=right]:sm:max-w-[434px]" : "max-h-[94dvh] rounded-t-3xl border-t-0 bg-card pb-[env(safe-area-inset-bottom)] ring-1 ring-border",
        )}
      >
        {open && <IncomeForm {...preview} onDone={() => onOpenChange(false)} />}
      </SheetContent>
    </EditorSheet>
  );
}

function IncomeForm({ month, totals, period, skipCarry, onDone }: BudgetPreview & { onDone: () => void }) {
  const focusKey = useRef<number | null>(null);
  const [lines, setLines] = useState<Line[]>(
    month.income.map((e, i) => ({ key: i, label: e.label, amount: plain(e.amountCents), isRecurring: e.isRecurring })),
  );
  const [savings, setSavings] = useState(plain(month.savingsCents));
  const [pending, startTransition] = useTransition();
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const touch = (id: string) => setTouched((prev) => ({ ...prev, [id]: true }));
  useEditorGuard({ lines, savings }, pending);

  const update = (key: number, patch: Partial<Line>) =>
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  const parsedLines = lines.map((l) => {
    const cents = parseBudgetEntry(l.amount);
    return {
      ...l, cents,
      sourceError: touched[`source-${l.key}`] && !l.label.trim(),
      amountError: touched[`amount-${l.key}`] && cents === null,
    };
  });
  const savingsCents = parseBudgetEntry(savings);
  const savingsError = touched.savings && savingsCents === null;
  const firstInvalid = parsedLines.find((l) => l.cents === null || !l.label.trim());
  const valid = savingsCents !== null && !firstInvalid;
  const invalidField = firstInvalid
    ? `${firstInvalid.label.trim() ? "amount" : "source"}-${firstInvalid.key}`
    : "savings";

  const income = parsedLines.some((line) => line.cents === null)
    ? null
    : parsedLines.reduce((sum, line) => sum + (line.cents ?? 0), 0);
  // Both balances change by the same amount. Keep the dashboard's payments and carry setting.
  const delta = income === null || savingsCents === null
    ? null
    : income - totals.incomeCents + totals.savingsCents - savingsCents;
  const { carryCents } = totals;
  const primaryLabel = period === "past" ? "Ended with" : period === "future" ? "Will be available" : "Available now";
  const primaryBase = period === "past" ? totals.endForecastCents : totals.availableNowCents;
  const [announcement, setAnnouncement] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => {
      if (delta === null) {
        setAnnouncement("Complete the amounts to preview your balance.");
        return;
      }
      const forecast = period === "past" ? "" : ` End forecast: ${formatEUR(totals.endForecastCents + delta)}.`;
      setAnnouncement(`${primaryLabel}: ${formatEUR(primaryBase + delta)}.${forecast}`);
    }, 500);
    return () => clearTimeout(timer);
  }, [delta, period, primaryBase, primaryLabel, totals.endForecastCents]);
  const balance = (base: number) => delta === null ? "—" : (
    <span className={cn(base + delta < 0 && "text-signal")}><Money value={formatEUR(base + delta)} /></span>
  );
  const rate = income !== null && income > 0 && savingsCents !== null ? (savingsCents / income) * 100 : null;
  const field = "h-11 rounded-xl border-transparent bg-secondary dark:bg-secondary";

  function save() {
    if (!valid || savingsCents === null) return;
    startTransition(async () => {
      const saved = await withToast(
        updateMonthMeta({
          monthId: month.id || null,
          ym: { year: month.year, month: month.month },
          savingsCents,
          income: parsedLines.map((l) => ({ label: l.label.trim(), amountCents: l.cents!, isRecurring: l.isRecurring })),
        }),
        "Income and savings saved",
      );
      if (saved) onDone();
    });
  }

  return (
    <>
      <SheetHeader className="gap-1 p-5">
        <SheetDescription className="eyebrow">{monthName(month.month)} {month.year}</SheetDescription>
        <SheetTitle className="text-xl font-semibold tracking-tight">Income &amp; savings</SheetTitle>
      </SheetHeader>
      <p className="sr-only" role="status" aria-atomic="true">{announcement}</p>
      <div className="sticky top-0 z-10 shrink-0 bg-card px-5 pb-2">
        <div className="tabular flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 rounded-2xl bg-secondary px-4 py-3">
          <div>
            <p className="text-xs text-secondary-foreground">{primaryLabel}</p>
            <p className="text-xl font-semibold tracking-tight">{balance(primaryBase)}</p>
          </div>
          {period !== "past" && (
            <div>
              <p className="text-xs text-secondary-foreground">End forecast</p>
              <p className="text-xl font-semibold tracking-tight">{balance(totals.endForecastCents)}</p>
            </div>
          )}
        </div>
      </div>
      <fieldset disabled={pending} className="flex min-w-0 shrink-0 flex-col gap-5 px-5 pb-6">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">Carried over from {monthName(addMonths(month, -1).month)}</span>
          <span className="tabular font-medium">
            {skipCarry ? "Excluded" : <>{carryCents > 0 && "+"}<Money value={formatEUR(carryCents)} /></>}
          </span>
        </div>
        <div className="flex flex-col gap-3">
          <div className="flex justify-between font-medium">
            <span>Income</span>
            <span className="tabular">{income === null ? "—" : <Money value={formatEUR(income)} />}</span>
          </div>
          {parsedLines.map((l, i) => (
            <div key={l.key} role="group" aria-label={`Income ${i + 1}: ${l.label || "Unnamed"}`}>
              <div className="flex gap-2">
                <Input autoComplete="off"
                  id={`source-${l.key}`}
                  value={l.label}
                  ref={(input) => {
                    if (input && focusKey.current === l.key) {
                      focusKey.current = null;
                      input.focus();
                      input.select();
                    }
                  }}
                  onBlur={() => touch(`source-${l.key}`)}
                  aria-invalid={Boolean(l.sourceError)}
                  aria-describedby={l.sourceError ? `source-error-${l.key}` : undefined}
                  maxLength={60}
                  onChange={(e) => update(l.key, { label: e.target.value })}
                  aria-label={`Income source ${i + 1}`}
                  className={cn(field, "flex-1")}
                />
                <Input autoComplete="off"
                  id={`amount-${l.key}`}
                  value={l.amount}
                  onChange={(e) => update(l.key, { amount: e.target.value })}
                  inputMode="decimal"
                  aria-label={`Amount in euros for ${l.label || "income"} (line ${i + 1})`}
                  placeholder="0.00"
                  onBlur={() => {
                    touch(`amount-${l.key}`);
                    if (l.cents !== null) update(l.key, { amount: plain(l.cents) });
                  }}
                  aria-invalid={Boolean(l.amountError)}
                  aria-describedby={l.amountError ? `amount-error-${l.key}` : undefined}
                  className={cn(field, "tabular w-28 text-right")}
                />
                <Button
                  variant="ghost"
                  size="icon" className="size-11 text-muted-foreground hover:text-destructive"
                  aria-label={`Remove ${l.label || "income"} (line ${i + 1})`}
                  onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
              {l.sourceError && <p id={`source-error-${l.key}`} className="mt-1 text-xs text-destructive">Enter an income source.</p>}
              {l.amountError && <p id={`amount-error-${l.key}`} className="mt-1 text-xs text-destructive">{l.amount.trim() ? amountHint : "Enter an income amount."}</p>}
              <label className="flex min-h-11 w-fit cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                <Switch disabled={pending} size="sm" checked={l.isRecurring} onCheckedChange={(v) => update(l.key, { isRecurring: Boolean(v) })} />
                Copy to new months
              </label>
            </div>
          ))}
          <Button
            variant="ghost" className="min-h-11 self-start px-0 text-primary hover:text-primary"
            disabled={pending || lines.length >= maxSources}
            onClick={() => {
              const key = Date.now();
              focusKey.current = key;
              setLines((ls) => [...ls, { key, label: "Extra", amount: "", isRecurring: false }]);
            }}
          >
            <Plus className="size-4" /> Add income
          </Button>
          {lines.length >= maxSources && (
            <p role="status" className="text-xs text-muted-foreground">
              All {maxSources} income sources are in use. Remove one to add another.
            </p>
          )}
        </div>
        <div className="grid grid-cols-[1fr_auto] items-center gap-y-3 border-t pt-5">
          <Label htmlFor="savings">Savings this month</Label>
          <Input autoComplete="off"
            id="savings"
            value={savings}
            onChange={(e) => setSavings(e.target.value)}
            inputMode="decimal"
            onBlur={() => {
              touch("savings");
              if (savingsCents !== null) setSavings(plain(savingsCents));
            }}
            aria-invalid={Boolean(savingsError)}
            aria-describedby={savingsError ? "savings-error" : undefined}
            className={cn(field, "tabular w-28 text-right")}
          />
          {savingsError && (
            <p id="savings-error" className="col-span-2 text-xs text-destructive">{savings.trim() ? amountHint : "Enter savings or 0 if you aren’t saving this month."}</p>
          )}
          {rate !== null && (
            <div className="col-span-2 text-xs text-muted-foreground">
              <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-track">
                <div className="h-full rounded-full bg-primary" style={{ width: Math.min(100, Math.max(0, rate)) + "%" }} />
              </div>
              {rate.toFixed(1)}% of income set aside
            </div>
          )}
        </div>
        {!valid && (
          <Button
            variant="ghost"
            className="min-h-11 text-primary hover:text-primary"
            onClick={() => {
              touch(invalidField);
              const input = document.getElementById(invalidField);
              input?.focus();
              input?.scrollIntoView({ block: "center" });
            }}
          >
            {firstInvalid ? `Complete income source ${parsedLines.indexOf(firstInvalid) + 1}` : "Check savings amount"}
          </Button>
        )}
        <Button onClick={save} disabled={!valid || pending} className="h-12 rounded-full text-base font-semibold">
          {pending ? "Saving…" : "Save changes"}
        </Button>
      </fieldset>
    </>
  );
}
