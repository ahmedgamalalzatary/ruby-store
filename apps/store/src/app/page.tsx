import Link from "next/link";
import type { CSSProperties } from "react";
import { descendantIds, listCategories, listProducts } from "@ruby/db";
import { Hero } from "@/components/Hero";
import { ProductCard } from "@/components/ProductCard";
import { BoltIcon, CashIcon, PhoneIcon, TruckIcon } from "@/components/icons";

const TILES = ["#d8dbde", "#c9d2db", "#cfd4c2", "#e0d8c8", "#d0d3da", "#c5cbd8"];

export default function Home() {
  const categories = listCategories();
  const products = listProducts({ activeOnly: true });
  const countIn = (id: number) => {
    const ids = new Set(descendantIds(categories, id));
    return products.filter((p) => ids.has(p.category_id)).length;
  };
  // Empty categories stay out of the storefront until they have something to sell.
  const mains = categories.filter((c) => c.parent_id === null && countIn(c.id) > 0);

  // "Pick your phone": the sub categories of the main category that has the most of them (the cases).
  const childrenOf = (id: number) => categories.filter((c) => c.parent_id === id && countIn(c.id) > 0);
  const caseCategory = [...mains].sort((a, b) => childrenOf(b.id).length - childrenOf(a.id).length)[0];
  const models = caseCategory ? childrenOf(caseCategory.id) : [];

  const newest = products.slice(0, 8);

  return (
    <>
      <Hero shopHref={caseCategory ? `/products?category=${caseCategory.id}` : "/products"} />

      <section className="section" aria-labelledby="cats">
        <div className="wrap">
          <div className="section-head">
            <h2 className="section-title" id="cats">
              تسوّق حسب القسم
            </h2>
            <Link href="/products" className="section-link">
              كل المنتجات
            </Link>
          </div>
          <div className="cat-grid">
            {mains.map((c, i) => (
              <Link
                key={c.id}
                href={`/products?category=${c.id}`}
                className="cat-tile"
                style={{ "--tile": TILES[i % TILES.length] } as CSSProperties}
              >
                <div>
                  <h3 className="cat-name">{c.name}</h3>
                  <span className="cat-count">{countIn(c.id)} منتج</span>
                </div>
                {c.image && <img src={c.image} alt="" loading="lazy" />}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {models.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }} aria-labelledby="models">
          <div className="wrap">
            <div className="section-head">
              <h2 className="section-title" id="models">
                اختار جراب موبايلك
              </h2>
            </div>
            <div className="models">
              {models.map((m) => (
                <Link key={m.id} href={`/products?category=${m.id}`} className="model-chip">
                  <span className="glyph">
                    <PhoneIcon />
                  </span>
                  <span>
                    {m.name}
                    <br />
                    <small>{countIn(m.id)} جراب</small>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {newest.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }} aria-labelledby="new">
          <div className="wrap">
            <div className="section-head">
              <h2 className="section-title" id="new">
                وصل جديد
              </h2>
              <Link href="/products?sort=new" className="section-link">
                شوف الكل
              </Link>
            </div>
            <div className="grid">
              {newest.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section">
        <div className="wrap promises">
          <div className="promise">
            <CashIcon size={32} />
            <div>
              <b>الدفع عند الاستلام</b>
              <p>بتدفع كاش لمندوب الشحن لما الطلب يوصلك.</p>
            </div>
          </div>
          <div className="promise">
            <TruckIcon size={32} />
            <div>
              <b>شحن 50 ج.م</b>
              <p>نفس السعر لأي محافظة في مصر.</p>
            </div>
          </div>
          <div className="promise">
            <BoltIcon size={32} />
            <div>
              <b>اطلب في دقيقة</b>
              <p>اسمك ورقمك وعنوانك بس، من غير حساب ولا باسورد.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
