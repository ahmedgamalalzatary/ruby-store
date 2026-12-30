import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { categoryPath, getProduct, listCategories, listProducts } from "@ruby/db";
import { discountPercent, money, SHIPPING_FEE } from "@ruby/db/format";
import { BuyBox } from "@/components/AddToBag";
import { Gallery } from "@/components/Gallery";
import { ProductCard } from "@/components/ProductCard";
import { CashIcon, TruckIcon } from "@/components/icons";

type Params = Promise<{ id: string }>;

function load(id: string) {
  const p = /^\d+$/.test(id) ? getProduct(Number(id)) : null;
  return p && p.is_active ? p : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = load((await params).id);
  return p ? { title: p.name, description: p.description.slice(0, 160) } : { title: "المنتج مش موجود" };
}

export default async function ProductPage({ params }: { params: Params }) {
  const p = load((await params).id);
  if (!p) notFound();

  const path = categoryPath(listCategories(), p.category_id);
  const off = discountPercent(p.price, p.compare_price);
  let related = listProducts({ activeOnly: true, categoryId: p.category_id, excludeId: p.id, limit: 4 });
  if (related.length < 4 && path.length > 1) {
    const more = listProducts({ activeOnly: true, categoryId: path[0].id, excludeId: p.id, limit: 8 });
    related = [...related, ...more.filter((m) => !related.some((r) => r.id === m.id))].slice(0, 4);
  }

  return (
    <div className="wrap">
      <div className="page-head" style={{ paddingBottom: 0 }}>
        <ol className="crumbs" aria-label="أنت هنا">
          <li>
            <Link href="/">الرئيسية</Link>
          </li>
          {path.map((c) => (
            <li key={c.id}>
              <Link href={`/products?category=${c.id}`}>{c.name}</Link>
            </li>
          ))}
        </ol>
      </div>

      <div className="pdp">
        <div style={{ "--tile": p.color ?? undefined } as CSSProperties}>
          <Gallery images={p.images} name={p.name} />
        </div>

        <div className="info">
          <div>
            <h1>{p.name}</h1>
          </div>
          <div className="price">
            <span>{money(p.price)}</span>
            {off && (
              <>
                <s>{money(p.compare_price!)}</s>
                <span className="save">وفّر {off}%</span>
              </>
            )}
          </div>
          <p className={`stock ${p.stock === 0 ? "out" : p.stock <= 5 ? "low" : "ok"}`}>
            {p.stock === 0
              ? "خلص من المخزون"
              : p.stock === 1
                ? "باقي قطعة واحدة بس"
                : p.stock === 2
                  ? "باقي قطعتين بس"
                  : p.stock <= 5
                    ? `باقي ${p.stock} قطع بس`
                    : "متوفر"}
          </p>
          <BuyBox
            product={{ id: p.id, name: p.name, price: p.price, image: p.images[0] ?? null, color: p.color, stock: p.stock }}
          />
          <ul className="perks">
            <li>
              <CashIcon size={20} /> الدفع كاش عند الاستلام
            </li>
            <li>
              <TruckIcon size={20} /> شحن {money(SHIPPING_FEE)} لأي محافظة
            </li>
          </ul>
          {p.description && <p className="desc">{p.description}</p>}
        </div>
      </div>

      {related.length > 0 && (
        <section className="section" aria-labelledby="related">
          <div className="section-head">
            <h2 className="section-title" id="related">
              ممكن يعجبك كمان
            </h2>
          </div>
          <div className="grid">
            {related.map((r) => (
              <ProductCard key={r.id} product={r} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
