import Link from "next/link";
import type { Product } from "@ruby/db";
import { discountPercent, money } from "@ruby/db/format";
import { QuickAdd } from "./AddToBag";
import { CartIcon } from "./icons";

export function ProductCard({ product: p }: { product: Product }) {
  const off = discountPercent(p.price, p.compare_price);
  const image = p.images[0] ?? null;
  const hasColors = p.variants.length > 0;
  // "From" only when the colors are not all one price.
  const from = p.variants.some((v) => v.price !== p.price);
  return (
    <article className="card">
      <div className="card-tile">
        {image && <img src={image} alt="" loading="lazy" />}
        {off && <span className="card-badge">خصم {off}%</span>}
        {p.category_name && <span className="card-cat">{p.category_name}</span>}
        {p.stock === 0 && (
          <div className="card-soldout">
            <span>خلص من المخزون</span>
          </div>
        )}
      </div>
      <div className="card-body">
        <h3 className="card-name">
          <Link href={`/products/${p.id}`}>{p.name}</Link>
        </h3>
        {hasColors && (
          <p className="card-dots">
            {p.variants.slice(0, 6).map((v) => (
              <i key={v.id} style={{ background: v.hex }} title={v.name} />
            ))}
            {p.variants.length > 6 && <span>+{p.variants.length - 6}</span>}
            <span className="sr-only">متاح بـ {p.variants.length} ألوان</span>
          </p>
        )}
        {p.description && <p className="card-desc">{p.description}</p>}
        <div className="card-foot">
          <p className="price">
            {from && <small>من</small>}
            <span>{money(p.price)}</span>
            {off && <s>{money(p.compare_price!)}</s>}
          </p>
          {hasColors ? (
            p.stock === 0 ? (
              <button className="card-add" disabled>
                <CartIcon size={16} />
                خلص
              </button>
            ) : (
              <Link href={`/products/${p.id}`} className="card-add" aria-label={`اختار لون ${p.name}`}>
                <CartIcon size={16} />
                اختار اللون
              </Link>
            )
          ) : (
            <QuickAdd
              product={{
                id: p.id,
                variantId: null,
                colorName: null,
                name: p.name,
                price: p.price,
                image,
                stock: p.stock,
              }}
            />
          )}
        </div>
      </div>
    </article>
  );
}
