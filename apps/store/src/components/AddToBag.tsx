"use client";

import { useState } from "react";
import { lineKey, useBag, type BagLine } from "./BagProvider";
import { CartIcon } from "./icons";

/** A product (in one color, when it has colors) as the bag needs it. */
export type BagProductInfo = Omit<BagLine, "qty">;

const inBagOf = (lines: BagLine[], product: BagProductInfo) =>
  lines.find((l) => lineKey(l) === lineKey(product))?.qty ?? 0;

/** The "add to cart" button on a product card. */
export function QuickAdd({ product, big = false }: { product: BagProductInfo; big?: boolean }) {
  const bag = useBag();
  const full = inBagOf(bag.lines, product) >= Math.min(20, product.stock);
  const label = product.colorName ? `${product.name} ${product.colorName}` : product.name;
  return (
    <button
      className={big ? "btn btn-primary btn-lg" : "card-add"}
      onClick={() => bag.add(product)}
      disabled={product.stock === 0 || full}
      aria-label={product.stock === 0 || full ? undefined : `أضف ${label} للسلة`}
    >
      <CartIcon size={16} />
      {product.stock === 0 ? "خلص" : full ? "في السلة" : "أضف للسلة"}
    </button>
  );
}

/** Quantity and "add to bag" on the product page. */
export function BuyBox({ product }: { product: BagProductInfo }) {
  const bag = useBag();
  const [qty, setQty] = useState(1);
  const room = Math.max(0, Math.min(20, product.stock) - inBagOf(bag.lines, product));

  if (product.stock === 0) {
    return (
      <button className="btn btn-primary btn-block" disabled>
        {product.colorName ? `اللون ${product.colorName} خلص من المخزون` : "خلص من المخزون"}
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
        {room === 0 ? "كل الكمية المتاحة في سلتك" : "أضف للسلة"}
      </button>
    </div>
  );
}
