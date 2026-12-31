"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ArrowIcon, PhoneIcon } from "./icons";

export interface HomeCategory {
  id: number;
  name: string;
  /** Its products (sub categories included), in the order set for its page in the ERP. */
  productIds: number[];
}

const SHOWN = 8;

/** The products in their set order, filtered by main category. Cards come from the server. */
export function HomeProducts({
  productIds,
  categories,
  cards,
}: {
  /** Every shown product, in the «كل المنتجات» order. */
  productIds: number[];
  categories: HomeCategory[];
  cards: Record<number, ReactNode>;
}) {
  const [cat, setCat] = useState<number | null>(null);

  const chosen = categories.find((c) => c.id === cat);
  const list = chosen ? chosen.productIds : productIds;
  const shown = list.slice(0, SHOWN);
  const moreHref = chosen ? `/products?category=${chosen.id}` : "/products";

  return (
    <>
      <div className="shelf-head">
        <div>
          <p className="kicker">وصل جديد</p>
          <h2 className="section-title" id="latest">
            أحدث <span>المنتجات</span>
          </h2>
        </div>
      </div>

      {categories.length > 0 && (
        <div className="cat-chips" role="group" aria-label="الأقسام">
          <button aria-pressed={cat === null} onClick={() => setCat(null)}>
            الكل
          </button>
          {categories.map((c) => (
            <button key={c.id} aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>
              {c.name}
            </button>
          ))}
        </div>
      )}

      {shown.length > 0 ? (
        <div className="grid">{shown.map((id) => cards[id])}</div>
      ) : (
        <div className="soon">
          <span className="feature-icon">
            <PhoneIcon size={26} />
          </span>
          <h3 className="section-title">
            {chosen ? chosen.name : "المنتجات"} <span>جاية قريب</span>
          </h3>
          <p>بنجهّز التشكيلة دلوقتي. ارجع لنا كمان شوية.</p>
        </div>
      )}

      {list.length > SHOWN && (
        <div className="shelf-more">
          <Link href={moreHref} className="btn btn-light btn-lg">
            شوف كل {chosen ? chosen.name : "المنتجات"}
            <ArrowIcon size={20} />
          </Link>
        </div>
      )}
    </>
  );
}
