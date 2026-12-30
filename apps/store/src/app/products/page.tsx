import type { Metadata } from "next";
import Link from "next/link";
import {
  buildTree,
  categoryPath,
  descendantIds,
  listCategories,
  listProducts,
  type CategoryNode,
  type ProductSort,
} from "@ruby/db";
import { ProductCard } from "@/components/ProductCard";

type Search = Promise<{ category?: string; q?: string; sort?: string }>;

const SORTS: { key: ProductSort; label: string }[] = [
  { key: "new", label: "الأحدث" },
  { key: "price-asc", label: "الأرخص" },
  { key: "price-desc", label: "الأغلى" },
];

function read(params: Awaited<Search>) {
  const categories = listCategories();
  const categoryId = Number(params.category);
  const category = categories.find((c) => c.id === categoryId) ?? null;
  const sort = SORTS.some((s) => s.key === params.sort) ? (params.sort as ProductSort) : "new";
  const q = (params.q ?? "").trim().slice(0, 80);
  return { categories, category, sort, q };
}

export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> {
  const { category, q } = read(await searchParams);
  return { title: q ? `نتايج «${q}»` : (category?.name ?? "كل المنتجات") };
}

export default async function ProductsPage({ searchParams }: { searchParams: Search }) {
  const { categories, category, sort, q } = read(await searchParams);
  const products = listProducts({ activeOnly: true, categoryId: category?.id, search: q, sort });
  const all = listProducts({ activeOnly: true });
  const countIn = (id: number) => {
    const ids = new Set(descendantIds(categories, id));
    return all.filter((p) => ids.has(p.category_id)).length;
  };
  const tree = buildTree(categories);
  const path = category ? categoryPath(categories, category.id) : [];
  const mains = categories.filter((c) => c.parent_id === null);
  // Chips on phones: the siblings and children of where you are, or the main categories.
  const children = category ? categories.filter((c) => c.parent_id === category.id && countIn(c.id) > 0) : [];
  const chipSource = (
    category ? (children.length ? children : categories.filter((c) => c.parent_id === category.parent_id)) : mains
  ).filter((c) => countIn(c.id) > 0 || c.id === category?.id);

  const href = (next: { category?: number | null; sort?: ProductSort }) => {
    const p = new URLSearchParams();
    const cat = next.category === undefined ? category?.id : next.category;
    if (cat) p.set("category", String(cat));
    if (q) p.set("q", q);
    const s = next.sort ?? sort;
    if (s !== "new") p.set("sort", s);
    const str = p.toString();
    return `/products${str ? `?${str}` : ""}`;
  };

  const title = q ? `نتايج البحث عن «${q}»` : (category?.name ?? "كل المنتجات");

  return (
    <div className="wrap">
      <div className="page-head">
        <ol className="crumbs" aria-label="أنت هنا">
          <li>
            <Link href="/">الرئيسية</Link>
          </li>
          <li>
            <Link href="/products">كل المنتجات</Link>
          </li>
          {path.slice(0, -1).map((c) => (
            <li key={c.id}>
              <Link href={`/products?category=${c.id}`}>{c.name}</Link>
            </li>
          ))}
        </ol>
        <h1 className="page-title">{title}</h1>
        <p className="page-sub">{products.length === 0 ? "مفيش منتجات هنا" : `${products.length} منتج`}</p>
      </div>

      <div className="catalog">
        <aside className="filters" aria-label="تصفية">
          <form className="search-form" action="/products" role="search">
            {category && <input type="hidden" name="category" value={category.id} />}
            <label htmlFor="catalog-q" className="sr-only">
              ابحث
            </label>
            <input id="catalog-q" name="q" type="search" defaultValue={q} placeholder="ابحث في المنتجات" />
          </form>
          <nav className="chips" aria-label="الأقسام">
            <Link href={href({ category: category?.parent_id ?? null })} aria-current={!category ? "page" : undefined}>
              {category ? "رجوع" : "الكل"}
            </Link>
            {chipSource.map((c) => (
              <Link key={c.id} href={href({ category: c.id })} aria-current={c.id === category?.id ? "page" : undefined}>
                {c.name}
              </Link>
            ))}
          </nav>
          <div className="tree-box">
            <h2>الأقسام</h2>
            <ul className="tree">
              <li>
                <Link href={href({ category: null })} aria-current={!category ? "page" : undefined}>
                  <span>كل المنتجات</span>
                  <span className="n num">{all.length}</span>
                </Link>
              </li>
              <Branch nodes={tree} current={category?.id} href={(id) => href({ category: id })} count={countIn} />
            </ul>
          </div>
        </aside>

        <div>
          <div className="toolbar">
            <nav className="sort" aria-label="الترتيب">
              {SORTS.map((s) => (
                <Link key={s.key} href={href({ sort: s.key })} aria-current={s.key === sort ? "true" : undefined}>
                  {s.label}
                </Link>
              ))}
            </nav>
          </div>
          {products.length === 0 ? (
            <div className="empty">
              <b>مالقيناش منتجات بالشكل ده</b>
              <p>{q ? "جرّب كلمة تانية، أو دوّر في كل الأقسام." : "القسم ده لسه فاضي، شوف باقي الأقسام."}</p>
              <Link href="/products" className="btn btn-ghost">
                شوف كل المنتجات
              </Link>
            </div>
          ) : (
            <div className="grid">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Branch({
  nodes,
  current,
  href,
  count,
}: {
  nodes: CategoryNode[];
  current?: number;
  href: (id: number) => string;
  count: (id: number) => number;
}) {
  return (
    <>
      {nodes
        .filter((n) => count(n.id) > 0 || n.id === current)
        .map((n) => (
        <li key={n.id}>
          <Link href={href(n.id)} aria-current={n.id === current ? "page" : undefined}>
            <span>{n.name}</span>
            <span className="n num">{count(n.id)}</span>
          </Link>
          {n.children.length > 0 && (
            <ul>
              <Branch nodes={n.children} current={current} href={href} count={count} />
            </ul>
          )}
        </li>
      ))}
    </>
  );
}
