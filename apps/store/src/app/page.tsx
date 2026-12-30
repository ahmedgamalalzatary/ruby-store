import Link from "next/link";
import type { CSSProperties } from "react";
import { descendantIds, listCategories, listProducts } from "@ruby/db";
import { discountPercent, money, SHIPPING_FEE } from "@ruby/db/format";
import { QuickAdd } from "@/components/AddToBag";
import { Hero } from "@/components/Hero";
import { HomeProducts } from "@/components/HomeProducts";
import { ProductCard } from "@/components/ProductCard";
import { BoltIcon, CashIcon, PhoneIcon, TagIcon, TruckIcon } from "@/components/icons";

export default function Home() {
  const categories = listCategories();
  const products = listProducts({ activeOnly: true });

  // Empty categories stay out of the storefront until they have something to sell.
  const mains = categories
    .filter((c) => c.parent_id === null)
    .map((c) => ({ id: c.id, name: c.name, ids: descendantIds(categories, c.id) }))
    .filter((c) => products.some((p) => c.ids.includes(p.category_id)));

  // The offer: the in-stock product with the biggest real discount.
  const deal = products
    .filter((p) => p.stock > 0 && discountPercent(p.price, p.compare_price))
    .sort((a, b) => b.compare_price! - b.price - (a.compare_price! - a.price))[0];

  const cards = Object.fromEntries(products.map((p) => [p.id, <ProductCard key={p.id} product={p} />]));

  return (
    <>
      <Hero dealHref={deal ? "#offer" : null} />

      <section className="features" aria-label="ليه تطلب من روبي ستور">
        <div className="wrap features-grid">
          <div className="feature">
            <span className="feature-icon">
              <TruckIcon size={24} />
            </span>
            <div>
              <h3>شحن لكل المحافظات</h3>
              <p>{money(SHIPPING_FEE)} لأي محافظة في مصر</p>
            </div>
          </div>
          <div className="feature">
            <span className="feature-icon">
              <CashIcon size={24} />
            </span>
            <div>
              <h3>دفع عند الاستلام</h3>
              <p>بتدفع كاش لمندوب الشحن لما الطلب يوصلك</p>
            </div>
          </div>
          <div className="feature">
            <span className="feature-icon">
              <BoltIcon size={24} />
            </span>
            <div>
              <h3>اطلب في دقيقة</h3>
              <p>اسمك ورقمك وعنوانك بس، من غير حساب</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="latest">
        <div className="wrap">
          {products.length > 0 ? (
            <HomeProducts
              products={products.map((p) => ({ id: p.id, price: p.price, category_id: p.category_id }))}
              categories={mains}
              cards={cards}
            />
          ) : (
            <div className="soon">
              <span className="feature-icon">
                <PhoneIcon size={26} />
              </span>
              <h2 className="section-title" id="latest">
                المنتجات <span>جاية قريب</span>
              </h2>
              <p>بنجهّز التشكيلة دلوقتي. ارجع لنا كمان شوية.</p>
            </div>
          )}
        </div>
      </section>

      {deal && (
        <section className="offer" id="offer" aria-labelledby="offer-title">
          <div className="wrap">
            <div className="offer-box">
              <div className="offer-copy">
                <span className="pill pill-dark">
                  <TagIcon size={16} />
                  أكبر خصم دلوقتي
                </span>
                <h2 id="offer-title">{deal.name}</h2>
                {deal.description && <p>{deal.description}</p>}
                <p className="offer-price">
                  <span>{money(deal.price)}</span>
                  <s>{money(deal.compare_price!)}</s>
                </p>
                <div className="offer-actions">
                  <QuickAdd
                    big
                    product={{
                      id: deal.id,
                      name: deal.name,
                      price: deal.price,
                      image: deal.images[0] ?? null,
                      color: deal.color,
                      stock: deal.stock,
                    }}
                  />
                  <Link href={`/products/${deal.id}`} className="btn btn-outline-light btn-lg">
                    تفاصيل المنتج
                  </Link>
                </div>
              </div>
              <div className="offer-media" style={{ "--tile": deal.color ?? undefined } as CSSProperties}>
                {deal.images[0] && <img src={deal.images[0]} alt="" />}
                {deal.category_name && <span className="offer-chip">{deal.category_name}</span>}
                <span className="offer-chip offer-save">وفّر {money(deal.compare_price! - deal.price)}</span>
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
