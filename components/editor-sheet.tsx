"use client";

import { createContext, useContext, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Sheet } from "@/components/ui/sheet";

const Guard = createContext<RefObject<{ dirty: boolean; pending: boolean }> | null>(null);

export function EditorSheet({ open, onOpenChange, children }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  const guardRef = useRef({ dirty: false, pending: false });
  function change(next: boolean) {
    if (!next && (guardRef.current.pending || (guardRef.current.dirty && !window.confirm("Discard your unsaved changes?")))) return;
    onOpenChange(next);
  }
  return (
    <Guard.Provider value={guardRef}>
      <Sheet open={open} onOpenChange={change}>{children}</Sheet>
    </Guard.Provider>
  );
}

// Snapshot the serializable fields once, even if server data refreshes behind the open sheet.
export function useEditorGuard(fields: Record<string, unknown>, pending: boolean) {
  const guardRef = useContext(Guard);
  const snapshot = JSON.stringify(fields);
  const [initial] = useState(snapshot);
  const dirty = snapshot !== initial;
  useLayoutEffect(() => {
    if (!guardRef) return;
    guardRef.current = { dirty, pending };
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    if (dirty) window.addEventListener("beforeunload", warn);
    return () => {
      guardRef.current = { dirty: false, pending: false };
      window.removeEventListener("beforeunload", warn);
    };
  }, [guardRef, dirty, pending]);
}
