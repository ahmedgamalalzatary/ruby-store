import Link from "next/link";
import type { CSSProperties } from "react";
import type { Product } from "@ruby/db";
import { discountPercent, money } from "@ruby/db/format";
import { QuickAdd } from "./AddToBag";

export function ProductCard({ product: p }: { product: Product }) {
  const off = discountPercent(p.price, p.compare_price);
  const image = p.images[0] ?? null;
  return (
    <article className="card">
      <div className="card-tile" style={{ "--tile": p.color ?? undefined } as CSSProperties}>
        {image && <img src={image} alt="" loading="lazy" />}
        {off && <span className="card-badge num">-{off}%</span>}
        {p.stock === 0 ? (
          <div className="card-soldout">
            <span>خلص</span>
          </div>
        ) : (
          <QuickAdd
            product={{ id: p.id, name: p.name, price: p.price, image, color: p.color, stock: p.stock }}
          />
        )}
      </div>
      <div>
        <p className="card-cat">{p.category_name}</p>
        <h3 className="card-name">
          <Link href={`/products/${p.id}`}>{p.name}</Link>
        </h3>
        <p className="price">
          <span>{money(p.price)}</span>
          {off && <s>{money(p.compare_price!)}</s>}
        </p>
      </div>
    </article>
  );
}
