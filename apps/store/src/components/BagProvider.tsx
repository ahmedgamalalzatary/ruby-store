"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

/** One line in the bag, with what was shown when it was added; prices are re-read before checkout. */
export interface BagLine {
  /** The product id. */
  id: number;
  /** The chosen color, or null for a product without colors. */
  variantId: number | null;
  colorName: string | null;
  qty: number;
  name: string;
  price: number;
  image: string | null;
  stock: number;
}

/** One product in one color is one line. */
export const lineKey = (l: { id: number; variantId: number | null }) => `${l.id}:${l.variantId ?? ""}`;

interface Bag {
  lines: BagLine[];
  count: number;
  subtotal: number;
  isOpen: boolean;
  /** Changes every time something is added, so the bag button can bounce. */
  addedAt: number;
  add: (line: Omit<BagLine, "qty">, qty?: number) => void;
  /** Lines are found by lineKey. */
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  replace: (lines: BagLine[]) => void;
  clear: () => void;
  open: () => void;
  close: () => void;
}

const KEY = "ruby-bag-v1";
const MAX = 20;
const BagContext = createContext<Bag | null>(null);

export function BagProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<BagLine[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [isOpen, setOpen] = useState(false);
  const [addedAt, setAddedAt] = useState(0);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      if (Array.isArray(saved))
        setLines(
          saved
            .filter((l) => l && typeof l.id === "number" && l.qty > 0)
            // Bags saved before colors existed have no variantId or colorName.
            .map((l) => ({ ...l, variantId: l.variantId ?? null, colorName: l.colorName ?? null })),
        );
    } catch {
      /* private mode or bad data: start empty */
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(lines));
    } catch {
      /* storage full or blocked: the bag still works for this visit */
    }
  }, [lines, loaded]);

  const add = useCallback((line: Omit<BagLine, "qty">, qty = 1) => {
    setLines((current) => {
      const key = lineKey(line);
      const found = current.find((l) => lineKey(l) === key);
      const limit = Math.min(MAX, line.stock);
      if (found)
        return current.map((l) => (lineKey(l) === key ? { ...l, ...line, qty: Math.min(limit, l.qty + qty) } : l));
      return [...current, { ...line, qty: Math.min(limit, qty) }];
    });
    setAddedAt(Date.now());
    setOpen(true);
  }, []);

  const setQty = useCallback((key: string, qty: number) => {
    setLines((current) =>
      current.map((l) => (lineKey(l) === key ? { ...l, qty: Math.max(1, Math.min(MAX, qty)) } : l)),
    );
  }, []);

  const remove = useCallback((key: string) => setLines((c) => c.filter((l) => lineKey(l) !== key)), []);
  const clear = useCallback(() => setLines([]), []);
  const replace = useCallback((next: BagLine[]) => setLines(next), []);
  const open = useCallback(() => setOpen(true), []);
  const close = useCallback(() => setOpen(false), []);

  const value = useMemo<Bag>(
    () => ({
      lines,
      count: lines.reduce((s, l) => s + l.qty, 0),
      subtotal: lines.reduce((s, l) => s + l.qty * l.price, 0),
      isOpen,
      addedAt,
      add,
      setQty,
      remove,
      replace,
      clear,
      open,
      close,
    }),
    [lines, isOpen, addedAt, add, setQty, remove, replace, clear, open, close],
  );

  return <BagContext.Provider value={value}>{children}</BagContext.Provider>;
}

export function useBag(): Bag {
  const bag = useContext(BagContext);
  if (!bag) throw new Error("useBag must be used inside BagProvider");
  return bag;
}
