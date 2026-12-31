import Link from "next/link";
import { listCategories, listProducts } from "@ruby/db";
import { discountPercent, money, SHIPPING_FEE } from "@ruby/db/format";
import { QuickAdd } from "@/components/AddToBag";
import { Hero } from "@/components/Hero";
import { HomeProducts } from "@/components/HomeProducts";
import { ProductCard } from "@/components/ProductCard";
import { BoltIcon, CashIcon, TagIcon, TruckIcon } from "@/components/icons";

export default function Home() {
  const categories = listCategories();
  const products = listProducts({ activeOnly: true });

  // Every main category gets a chip, even before it has products (it then says "coming soon").
  // Each chip lists its products in that category page's own order, set in the ERP.
  const mains = categories
    .filter((c) => c.parent_id === null)
    .map((c) => ({
      id: c.id,
      name: c.name,
      productIds: listProducts({ activeOnly: true, categoryId: c.id }).map((p) => p.id),
    }));

  // The offer: the in-stock product (or color of a product) with the biggest real discount.
  const deal = products
    .flatMap((p) =>
      p.variants.length === 0
        ? [{ ...p, variantId: null as number | null, colorName: null as string | null }]
        : p.variants.map((v) => ({
            ...p,
            price: v.price,
            compare_price: v.compare_price,
            stock: v.stock,
            images: v.images,
            variantId: v.id as number | null,
            colorName: v.name as string | null,
          })),
    )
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
          <HomeProducts
            productIds={products.map((p) => p.id)}
            categories={mains}
            cards={cards}
          />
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
                <h2 id="offer-title">
                  {deal.name}
                  {deal.colorName && <small className="offer-color"> - {deal.colorName}</small>}
                </h2>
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
                      variantId: deal.variantId,
                      colorName: deal.colorName,
                      name: deal.name,
                      price: deal.price,
                      image: deal.images[0] ?? null,
                      stock: deal.stock,
                    }}
                  />
                  <Link href={`/products/${deal.id}`} className="btn btn-outline-light btn-lg">
                    تفاصيل المنتج
                  </Link>
                </div>
              </div>
              <div className="offer-media">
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
