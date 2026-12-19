"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";

import { useState, useTransition } from "react";
import { withToast } from "@/lib/action-toast";
import { PositionPicker } from "@/components/position-picker";
import { Plus } from "lucide-react";
import type { Bill, Category } from "@/lib/dal/types";
import { moveBill, saveBill } from "@/lib/actions/bills";
import { formatEUR, formatPlain, parseAmount } from "@/lib/domain/money";
import { EditorSheet, useEditorGuard } from "@/components/editor-sheet";
import { SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { CategoryGlyph, CategoryIcon } from "@/components/month/category-badge";
import { PageHeader } from "@/components/page-header";
import { useIsDesktop } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { Money } from "@/components/money";

type Editing = { bill: Bill | null } | null;

export function BillsScreen({ bills, categories }: { bills: Bill[]; categories: Category[] }) {
  const [editing, setEditing] = useState<Editing>(null);
  const [pending, startTransition] = useTransition();
  const catById = new Map(categories.map((c) => [c.id, c]));
  const active = bills.filter((b) => b.active);
  const inactive = bills.filter((b) => !b.active);
  const monthlyCents = active.reduce((a, b) => a + b.defaultAmountCents, 0);

  const [reordering, setReordering] = useState(false);
  const move = (id: string, position: number) =>
    startTransition(async () => {
      await withToast(moveBill(id, position));
    });

  const row = (b: Bill, i: number) => (
    <li key={b.id} className="flex items-center gap-2 rounded-2xl pr-2 hover:bg-inset">
      <button
        type="button"
        disabled={reordering}
        onClick={() => setEditing({ bill: b })}
        className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pl-3 text-left"
      >
        <CategoryIcon category={catById.get(b.categoryId)} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] leading-tight">{b.name}</span>
          <span className="block truncate text-xs text-muted-foreground">
            {catById.get(b.categoryId)?.name}
            {b.isCreditCard && ", used as the card bill estimate"}
          </span>
        </span>
        {!reordering && <span className="tabular shrink-0 font-semibold"><Money value={formatEUR(b.defaultAmountCents)} /></span>}
      </button>
      {reordering && b.active && (
        <PositionPicker name={b.name} index={i} count={active.length} pending={pending} move={(position) => move(b.id, position)} />
      )}
    </li>
  );

  return (
    <div className="mx-auto w-full max-w-xl px-4 pt-4 lg:max-w-2xl lg:pt-8">
      <PageHeader title="Regular bills" subtitle={
          <>
            <Money value={formatEUR(monthlyCents)} /> a month, added to each new month as unpaid
          </>
        }>
        {active.length > 1 && (
          <Button variant="secondary" className="h-11 rounded-full text-primary" disabled={pending} onClick={() => setReordering(!reordering)}>
            {reordering ? "Done" : "Reorder"}
          </Button>
        )}
      </PageHeader>
      {active.length > 0 ? (
        <ul className="mb-4 overflow-hidden rounded-3xl bg-card p-1.5">{active.map(row)}</ul>
      ) : (
        <p className="mb-4 rounded-3xl bg-card px-4 py-10 text-center text-sm text-muted-foreground">
          No active bills yet. Add a regular bill to include it in new months.
        </p>
      )}
      <Button variant="outline" className="mb-6 h-11 w-full rounded-full" onClick={() => setEditing({ bill: null })}>
        <Plus className="size-4" /> Add a regular bill
      </Button>
      {inactive.length > 0 && (
        <>
          <p className="eyebrow mb-2 px-1">Paused</p>
          <ul className="overflow-hidden rounded-3xl bg-card p-1.5 opacity-70">{inactive.map(row)}</ul>
        </>
      )}
      <BillSheet editing={editing} onClose={() => setEditing(null)} categories={categories} />
    </div>
  );
}

function BillSheet({ editing, onClose, categories }: { editing: Editing; onClose: () => void; categories: Category[] }) {
  const isDesktop = useIsDesktop();
  return (
    <EditorSheet open={editing !== null} onOpenChange={(o) => !o && onClose()}>
      <SheetContent
        side={isDesktop ? "right" : "bottom"}
        className={cn(
          "gap-0 overflow-y-auto overscroll-contain",
          isDesktop ? "w-[420px] bg-card sm:max-w-[420px]" : "max-h-[94dvh] rounded-t-3xl border-t-0 bg-card pb-[env(safe-area-inset-bottom)] ring-1 ring-border",
        )}
      >
        {editing && <BillForm key={editing.bill?.id ?? "new"} bill={editing.bill} categories={categories} onDone={onClose} />}
      </SheetContent>
    </EditorSheet>
  );
}

function BillForm({ bill, categories, onDone }: { bill: Bill | null; categories: Category[]; onDone: () => void }) {
  const [name, setName] = useState(bill?.name ?? "");
  const [amount, setAmount] = useState(bill ? formatPlain(bill.defaultAmountCents).replace(/,/g, "") : "");
  const [categoryId, setCategoryId] = useState<string | null>(bill?.categoryId ?? null);
  const [active, setActive] = useState(bill?.active ?? true);
  const [pending, startTransition] = useTransition();
  useEditorGuard({ name, amount, categoryId, active }, pending);
  const cents = parseAmount(amount);
  const valid = name.trim() !== "" && cents !== null && cents >= 0 && categoryId !== null;

  function save() {
    if (!valid || cents === null || !categoryId) return;
    startTransition(async () => {
      const saved = await withToast(
        saveBill({ id: bill?.id ?? null, name: name.trim(), amountCents: cents, categoryId, active }),
        bill
          ? `Saved ${name.trim()}. Unpaid entries from this month on were updated.`
          : `Added ${name.trim()} to your regular bills.`,
      );
      if (saved) onDone();
    });
  }

  return (
    <>
      <SheetHeader className="px-4 pt-4">
        <SheetTitle>{bill ? "Edit bill" : "New regular bill"}</SheetTitle>
        <SheetDescription>
          Changes reach this month and later months, but only unpaid entries you haven&apos;t edited by hand.
        </SheetDescription>
      </SheetHeader>
      <div className="flex flex-col gap-4 px-4 pb-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="bill-name">Name</Label>
          <Input autoComplete="off" id="bill-name" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} className="h-11 text-base" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="bill-amount">
            {bill?.isCreditCard ? "Usual amount (€), used as the estimate" : "Usual amount (€)"}
          </Label>
          <Input autoComplete="off"
            id="bill-amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            inputMode="decimal"
            aria-invalid={amount !== "" && (cents === null || cents < 0)}
            aria-describedby="bill-error"
            className="tabular h-11 text-right text-base"
          />
          <span id="bill-error" role="status" className="text-sm text-signal empty:hidden">
            {amount !== "" && (cents === null || cents < 0) && "Enter a valid amount of €0 or more."}
          </span>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Category</Label>
          <RadioGroup className="flex flex-wrap gap-1.5" value={categoryId} onValueChange={setCategoryId} aria-label="Category">
            {categories
              .filter((c) => !c.archived || c.id === categoryId)
              .map((c) => (
                <Radio.Root
                  key={c.id}
                  value={c.id}
                  className={cn(
                    "cursor-pointer focus-visible:ring-2 focus-visible:ring-ring inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm",
                    categoryId === c.id ? "bg-primary text-primary-foreground" : "text-secondary-foreground hover:bg-accent",
                  )}
                >
                  <CategoryGlyph category={c} plain={categoryId === c.id} /> {c.name}
                </Radio.Root>
              ))}
          </RadioGroup>
        </div>
        {!bill?.isCreditCard && (
          <label className="flex items-center justify-between rounded-xl bg-inset px-3 py-3 text-sm">
            <span>
              Active
              <span className="block text-xs text-muted-foreground">Paused bills aren&apos;t added to new months</span>
            </span>
            <Switch checked={active} onCheckedChange={(v) => setActive(Boolean(v))} />
          </label>
        )}
        <Button onClick={save} disabled={!valid || pending} className="h-12 rounded-full text-base font-semibold">
          {pending ? "Saving…" : "Save"}
        </Button>
      </div>
    </>
  );
}
