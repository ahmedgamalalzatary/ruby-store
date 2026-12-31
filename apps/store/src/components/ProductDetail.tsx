"use client";

import { useState, type ReactNode } from "react";
import type { Variant } from "@ruby/db";
import { discountPercent, money } from "@ruby/db/format";
import { BuyBox } from "./AddToBag";
import { Gallery } from "./Gallery";

export interface DetailProduct {
  id: number;
  name: string;
  price: number;
  compare_price: number | null;
  stock: number;
  images: string[];
  variants: Variant[];
}

function stockText(stock: number) {
  if (stock === 0) return "خلص من المخزون";
  if (stock === 1) return "باقي قطعة واحدة بس";
  if (stock === 2) return "باقي قطعتين بس";
  if (stock <= 5) return `باقي ${stock} قطع بس`;
  return "متوفر";
}

/** Photos, price, stock and "add to cart" for one product; with colors, all of them follow the chosen color. */
export function ProductDetail({ product: p, children }: { product: DetailProduct; children?: ReactNode }) {
  // Start on the first color that is in stock.
  const [chosenId, setChosenId] = useState<number | null>(
    () => (p.variants.find((v) => v.stock > 0) ?? p.variants[0])?.id ?? null,
  );
  const chosen = p.variants.find((v) => v.id === chosenId) ?? null;
  const shown = chosen ?? p;
  const off = discountPercent(shown.price, shown.compare_price);

  return (
    <div className="pdp">
      <Gallery key={chosen?.id ?? "main"} images={shown.images} name={chosen ? `${p.name} ${chosen.name}` : p.name} />

      <div className="info">
        <div>
          <h1>{p.name}</h1>
        </div>
        <div className="price">
          <span>{money(shown.price)}</span>
          {off && (
            <>
              <s>{money(shown.compare_price!)}</s>
              <span className="save">وفّر {off}%</span>
            </>
          )}
        </div>

        {chosen && (
          <div className="colors">
            <p className="colors-label" id="color-label">
              اللون: <b>{chosen.name}</b>
            </p>
            <div className="swatches" role="radiogroup" aria-labelledby="color-label">
              {p.variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  role="radio"
                  aria-checked={v.id === chosen.id}
                  aria-label={v.stock === 0 ? `${v.name}، خلص` : v.name}
                  title={v.name}
                  className={`swatch${v.stock === 0 ? " is-out" : ""}`}
                  style={{ background: v.hex }}
                  onClick={() => setChosenId(v.id)}
                />
              ))}
            </div>
          </div>
        )}

        <p className={`stock ${shown.stock === 0 ? "out" : shown.stock <= 5 ? "low" : "ok"}`}>{stockText(shown.stock)}</p>
        <BuyBox
          key={chosen?.id ?? "main"}
          product={{
            id: p.id,
            variantId: chosen?.id ?? null,
            colorName: chosen?.name ?? null,
            name: p.name,
            price: shown.price,
            image: shown.images[0] ?? null,
            stock: shown.stock,
          }}
        />
        {children}
      </div>
    </div>
  );
}
