"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { Product } from "@ruby/db";
import { ArrowIcon, PhoneIcon } from "./icons";

export interface HomeCategory {
  id: number;
  name: string;
  /** The category and all its sub categories. */
  ids: number[];
}

type Sort = "new" | "price-asc" | "price-desc";

const SORTS: { key: Sort; label: string }[] = [
  { key: "new", label: "الأحدث" },
  { key: "price-asc", label: "السعر: من الأقل للأعلى" },
  { key: "price-desc", label: "السعر: من الأعلى للأقل" },
];

const SHOWN = 8;

/** The newest products, filtered by main category and sorted in place. Cards come from the server. */
export function HomeProducts({
  products,
  categories,
  cards,
}: {
  products: Pick<Product, "id" | "price" | "category_id">[];
  categories: HomeCategory[];
  cards: Record<number, ReactNode>;
}) {
  const [cat, setCat] = useState<number | null>(null);
  const [sort, setSort] = useState<Sort>("new");

  const chosen = categories.find((c) => c.id === cat);
  const list = products.filter((p) => !chosen || chosen.ids.includes(p.category_id));
  if (sort === "price-asc") list.sort((a, b) => a.price - b.price);
  if (sort === "price-desc") list.sort((a, b) => b.price - a.price);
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
        <label className="sort-select">
          <span>الترتيب:</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            {SORTS.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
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
        <div className="grid">{shown.map((p) => cards[p.id])}</div>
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
