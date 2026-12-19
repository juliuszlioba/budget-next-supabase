"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";

import { useState, useTransition } from "react";
import { withToast } from "@/lib/action-toast";
import { PositionPicker } from "@/components/position-picker";
import { LogOut, Plus } from "lucide-react";
import type { Category } from "@/lib/dal/types";
import { moveCategory, saveCategory } from "@/lib/actions/categories";
import { logout } from "@/lib/actions/auth";
import { EditorSheet, useEditorGuard } from "@/components/editor-sheet";
import { SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { CategoryIcon } from "@/components/month/category-badge";
import { PageHeader } from "@/components/page-header";
import { useIsDesktop } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { CATEGORY_ICONS, CATEGORY_ICON_KEYS, type CategoryIconKey } from "@/lib/category-icons";

export const PALETTE = [
  { hex: "#f2b340", name: "Amber" },
  { hex: "#e8954a", name: "Orange" },
  { hex: "#c9a46a", name: "Sand" },
  { hex: "#b8875c", name: "Copper" },
  { hex: "#8e8c87", name: "Grey" },
  { hex: "#d97a4a", name: "Rust" },
  { hex: "#e0c27a", name: "Gold" },
  { hex: "#f0a35e", name: "Apricot" },
  { hex: "#6e6c68", name: "Graphite" },
  { hex: "#a8a49c", name: "Stone" },
];

type Editing = { category: Category | null } | null;

export function SettingsScreen({ categories, email }: { categories: Category[]; email: string }) {
  const [editing, setEditing] = useState<Editing>(null);
  const [pending, startTransition] = useTransition();

  const [reordering, setReordering] = useState(false);
  const move = (id: string, position: number) =>
    startTransition(async () => {
      await withToast(moveCategory(id, position));
    });

  return (
    <div className="mx-auto w-full max-w-xl px-4 pt-4 lg:max-w-2xl lg:pt-8">
      <PageHeader title="Settings" />
      <div className="mb-2 flex items-center justify-between px-1">
        <h2 className="shrink-0 text-lg font-semibold tracking-tight">Categories</h2>
        {categories.length > 1 && (
          <Button variant="secondary" className="h-11 rounded-full text-primary" aria-label={reordering ? "Done reordering categories" : "Reorder categories"} disabled={pending} onClick={() => setReordering(!reordering)}>
            {reordering ? "Done" : "Reorder"}
          </Button>
        )}
      </div>
      <ul className="mb-3 overflow-hidden rounded-3xl bg-card p-1.5">
        {categories.map((c, i) => (
          <li key={c.id} className={cn("flex items-center gap-2 rounded-2xl pr-2 hover:bg-inset", c.archived && "opacity-50")}>
            <button
              type="button"
              disabled={reordering}
              onClick={() => setEditing({ category: c })}
              className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pl-3 text-left"
            >
              <CategoryIcon category={c} />
              <span className="min-w-0 flex-1 truncate text-[15px]">{c.name}</span>
              {!reordering && c.isEssential && (
                <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-medium text-accent-foreground">essential</span>
              )}
              {!reordering && c.archived && <span className="text-[11px] text-muted-foreground">archived</span>}
            </button>
            {reordering && (
              <PositionPicker name={c.name} index={i} count={categories.length} pending={pending} move={(position) => move(c.id, position)} />
            )}
          </li>
        ))}
      </ul>
      <Button variant="outline" className="mb-8 h-11 w-full rounded-full" onClick={() => setEditing({ category: null })}>
        <Plus className="size-4" /> Add a category
      </Button>

      <p className="eyebrow mb-2 px-1">Account</p>
      <div className="flex items-center justify-between rounded-3xl bg-card px-5 py-4">
        <span className="truncate text-sm">{email}</span>
        <form action={logout}>
          <Button type="submit" variant="ghost" size="sm">
            <LogOut className="size-4" /> Log out
          </Button>
        </form>
      </div>

      <p className="mt-10 mb-8 text-center text-xs text-muted-foreground/70">
        Version {process.env.NEXT_PUBLIC_APP_VERSION}
        {process.env.NEXT_PUBLIC_COMMIT_SHA && <> ({process.env.NEXT_PUBLIC_COMMIT_SHA})</>}, built{" "}
        {process.env.NEXT_PUBLIC_BUILD_DATE}
      </p>

      <CategorySheet editing={editing} onClose={() => setEditing(null)} />
    </div>
  );
}

function CategorySheet({ editing, onClose }: { editing: Editing; onClose: () => void }) {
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
        {editing && <CategoryForm key={editing.category?.id ?? "new"} category={editing.category} onDone={onClose} />}
      </SheetContent>
    </EditorSheet>
  );
}

function CategoryForm({ category, onDone }: { category: Category | null; onDone: () => void }) {
  const [name, setName] = useState(category?.name ?? "");
  const [icon, setIcon] = useState<CategoryIconKey>(
    CATEGORY_ICON_KEYS.includes(category?.icon as CategoryIconKey) ? (category!.icon as CategoryIconKey) : "package",
  );
  const [color, setColor] = useState(category?.color ?? PALETTE[0].hex);
  const [isEssential, setIsEssential] = useState(category?.isEssential ?? false);
  const [archived, setArchived] = useState(category?.archived ?? false);
  const [pending, startTransition] = useTransition();
  useEditorGuard({ name, icon, color, isEssential, archived }, pending);

  function save() {
    startTransition(async () => {
      const saved = await withToast(
        saveCategory({ id: category?.id ?? null, name: name.trim(), icon, color, isEssential, archived }),
        category ? `Saved ${name.trim()}` : `Added ${name.trim()}`,
      );
      if (saved) onDone();
    });
  }

  return (
    <>
      <SheetHeader className="px-4 pt-4">
        <SheetTitle>{category ? "Edit category" : "New category"}</SheetTitle>
        <SheetDescription>Essential categories make up the Essentials total.</SheetDescription>
      </SheetHeader>
      <div className="flex flex-col gap-4 px-4 pb-4">
        <div className="flex items-end gap-3">
          <CategoryIcon category={{ id: "", name, icon, color, isEssential, sortOrder: 0, archived }} className="size-11" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Label htmlFor="cat-name">Name</Label>
            <Input autoComplete="off" id="cat-name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} className="h-11 text-base" />
          </div>
        </div>
        <details className="rounded-xl bg-inset px-3">
          <summary className="cursor-pointer py-3 text-sm font-medium">Icon and colour</summary>
          <div className="space-y-4 pb-4">
            <div className="flex flex-col gap-1.5">
              <Label>Icon</Label>
              <RadioGroup className="grid grid-cols-[repeat(auto-fit,minmax(44px,1fr))] gap-1" value={icon} onValueChange={setIcon} aria-label="Icon">
                {CATEGORY_ICON_KEYS.map((key) => {
                  const Icon = CATEGORY_ICONS[key];
                  return (
                    <Radio.Root
                      key={key}
                      value={key}
                      aria-label={key.replace(/-/g, " ")}
                      className={cn(
                        "cursor-pointer focus-visible:ring-2 focus-visible:ring-ring flex aspect-square items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
                        icon === key && "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground",
                      )}
                    >
                      <Icon className="size-4.5" strokeWidth={1.9} />
                    </Radio.Root>
                  );
                })}
              </RadioGroup>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Colour</Label>
              <RadioGroup className="flex flex-wrap gap-2" value={color} onValueChange={setColor} aria-label="Colour">
                {PALETTE.map((c) => (
                  <Radio.Root
                    key={c.hex}
                    value={c.hex}
                    aria-label={c.name}
                    title={c.name}
                    className={cn("cursor-pointer focus-visible:ring-2 focus-visible:ring-ring size-11 rounded-full ring-offset-2 ring-offset-background", color === c.hex && "ring-2 ring-foreground")}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </RadioGroup>
            </div>
          </div>
        </details>
        <div className="flex flex-col gap-1 rounded-xl bg-inset px-3 py-1">
          <label className="flex items-center justify-between py-2 text-sm">
            <span>Essential<span className="block text-xs text-muted-foreground">Changes Essentials totals for previous years too.</span></span>
            <Switch checked={isEssential} onCheckedChange={(v) => setIsEssential(Boolean(v))} />
          </label>
          {category && (
            <label className="flex items-center justify-between py-2 text-sm">
              <span>
                Archived
                <span className="block text-xs text-muted-foreground">Hidden when adding, kept in history</span>
              </span>
              <Switch checked={archived} onCheckedChange={(v) => setArchived(Boolean(v))} />
            </label>
          )}
        </div>
        <Button onClick={save} disabled={pending || !name.trim()} className="h-12 rounded-full text-base font-semibold">
          {pending ? "Saving…" : "Save"}
        </Button>
      </div>
    </>
  );
}
