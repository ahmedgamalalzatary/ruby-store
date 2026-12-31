import type { Metadata } from "next";
import Link from "next/link";
import { listProducts } from "@ruby/db";
import { money } from "@ruby/db/format";
import { requireAdmin } from "@/lib/session";
import { categoryOptions } from "@/lib/categoryOptions";
import { moveProductAction } from "./actions";

export const metadata: Metadata = { title: "المنتجات" };

type Search = Promise<{ q?: string; category?: string; saved?: string; deleted?: string }>;

export default async function ProductsPage({ searchParams }: { searchParams: Search }) {
  await requireAdmin();
  const params = await searchParams;
  const categories = categoryOptions();
  const categoryId = categories.some((c) => c.id === Number(params.category)) ? Number(params.category) : undefined;
  const q = (params.q ?? "").trim();
  const products = listProducts({ categoryId, search: q });
  const pageName = categories.find((c) => c.id === categoryId)?.name ?? "كل المنتجات";
  // While searching only some products show, so moving one place would jump over hidden ones.
  const canMove = !q;

  return (
    <>
      <div className="head">
        <div>
          <h1>المنتجات</h1>
          <p>{products.length} منتج</p>
        </div>
        <Link href="/products/new" className="btn btn-primary">
          منتج جديد
        </Link>
      </div>

      {params.saved && (
        <p className="saved" role="status" style={{ marginBottom: 16 }}>
          اتحفظ المنتج.
        </p>
      )}
      {params.deleted && (
        <p className="saved" role="status" style={{ marginBottom: 16 }}>
          اتمسح المنتج.
        </p>
      )}

      <form className="actions" style={{ marginBottom: 16 }} role="search">
        <label htmlFor="q" className="sr-only">
          ابحث
        </label>
        <input id="q" name="q" className="input" style={{ maxWidth: 280 }} placeholder="ابحث بالاسم" defaultValue={q} />
        <label htmlFor="category" className="sr-only">
          القسم
        </label>
        <select id="category" name="category" className="input" style={{ maxWidth: 240 }} defaultValue={categoryId ?? ""}>
          <option value="">كل الأقسام</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {"\u00A0\u00A0\u00A0".repeat(c.depth)}
              {c.name}
            </option>
          ))}
        </select>
        <button className="btn">اعرض</button>
      </form>

      {products.length > 0 && (
        <p className="hint" style={{ marginBottom: 12 }}>
          {canMove
            ? `ده ترتيب صفحة «${pageName}» في المتجر. حرّك أي منتج بالأسهم؛ عشان ترتّب قسم تاني اختاره من القائمة.`
            : "امسح البحث عشان تقدر تغيّر الترتيب."}
        </p>
      )}

      <div className="panel">
        {products.length === 0 ? (
          <div className="empty">
            <b>مفيش منتجات</b>
            {q || categoryId ? "جرّب بحث تاني أو قسم تاني." : "ابدأ بإضافة أول منتج."}
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>الترتيب</th>
                  <th>
                    <span className="sr-only">الصورة</span>
                  </th>
                  <th>المنتج</th>
                  <th>السعر</th>
                  <th>المخزون</th>
                  <th>الحالة</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p, i) => (
                  <tr key={p.id} className="row-link">
                    <td style={{ width: 1 }}>
                      <div className="order-cell">
                        <span className="tnum">{i + 1}</span>
                        {canMove && (
                          <form action={moveProductAction} className="order-tools">
                            <input type="hidden" name="id" value={p.id} />
                            <input type="hidden" name="category" value={categoryId ?? ""} />
                            <button
                              name="direction"
                              value="up"
                              className="order-btn"
                              disabled={i === 0}
                              aria-label={`طلّع «${p.name}» مكان لفوق`}
                              title="لفوق"
                            >
                              <Chevron up />
                            </button>
                            <button
                              name="direction"
                              value="down"
                              className="order-btn"
                              disabled={i === products.length - 1}
                              aria-label={`نزّل «${p.name}» مكان لتحت`}
                              title="لتحت"
                            >
                              <Chevron />
                            </button>
                          </form>
                        )}
                      </div>
                    </td>
                    <td style={{ width: 72 }}>
                      {p.images[0] ? (
                        <img className="thumb" src={p.images[0]} alt="" />
                      ) : (
                        <div className="thumb" />
                      )}
                    </td>
                    <td>
                      <Link href={`/products/${p.id}`} className="row-main" style={{ fontWeight: 600 }}>
                        {p.name}
                      </Link>
                      <span className="sub">{p.category_name}</span>
                      {p.variants.length > 0 && (
                        <span className="dots" title={p.variants.map((v) => v.name).join("، ")}>
                          {p.variants.map((v) => (
                            <i key={v.id} style={{ background: v.hex }} />
                          ))}
                          <span className="sr-only">{p.variants.length} ألوان</span>
                        </span>
                      )}
                    </td>
                    <td>
                      {p.variants.some((v) => v.price !== p.price) && "من "}
                      {money(p.price)}
                      {p.compare_price && (
                        <span className="sub">
                          <s>{money(p.compare_price)}</s>
                        </span>
                      )}
                    </td>
                    <td className={`tnum ${p.stock === 0 ? "zero" : p.stock <= 5 ? "low" : ""}`}>{p.stock}</td>
                    <td>
                      <div className="actions" style={{ gap: 6 }}>
                        {p.is_active ? (
                          <span className="badge delivered">ظاهر</span>
                        ) : (
                          <span className="badge off">مخفي</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

function Chevron({ up = false }: { up?: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
      <path d={up ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6"} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
