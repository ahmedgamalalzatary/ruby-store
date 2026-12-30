"use client";

import { useState } from "react";
import { useBag } from "./BagProvider";
import { PlusIcon } from "./icons";

export interface BagProductInfo {
  id: number;
  name: string;
  price: number;
  image: string | null;
  color: string | null;
  stock: number;
}

/** The round "+" on a product card. */
export function QuickAdd({ product }: { product: BagProductInfo }) {
  const bag = useBag();
  return (
    <button className="card-add" onClick={() => bag.add(product)} aria-label={`أضف ${product.name} للشنطة`}>
      <PlusIcon />
    </button>
  );
}

/** Quantity and "add to bag" on the product page. */
export function BuyBox({ product }: { product: BagProductInfo }) {
  const bag = useBag();
  const [qty, setQty] = useState(1);
  const inBag = bag.lines.find((l) => l.id === product.id)?.qty ?? 0;
  const room = Math.max(0, Math.min(20, product.stock) - inBag);

  if (product.stock === 0) {
    return (
      <button className="btn btn-primary btn-block" disabled>
        خلص من المخزون
      </button>
    );
  }

  return (
    <div className="buy">
      <div className="stepper">
        <button onClick={() => setQty(qty + 1)} disabled={qty >= room} aria-label="زوّد الكمية">
          +
        </button>
        <output className="num" aria-live="polite" aria-label="الكمية">
          {Math.min(qty, Math.max(room, 1))}
        </output>
        <button onClick={() => setQty(qty - 1)} disabled={qty <= 1} aria-label="قلّل الكمية">
          −
        </button>
      </div>
      <button
        className="btn btn-primary"
        disabled={room === 0}
        onClick={() => {
          bag.add(product, Math.min(qty, room));
          setQty(1);
        }}
      >
        {room === 0 ? "كل الكمية المتاحة في شنطتك" : "أضف للشنطة"}
      </button>
    </div>
  );
}
