import type { Metadata } from "next";
import Link from "next/link";
import { listProducts } from "@ruby/db";
import { money } from "@ruby/db/format";
import { requireAdmin } from "@/lib/session";
import { categoryOptions } from "@/lib/categoryOptions";

export const metadata: Metadata = { title: "المنتجات" };

type Search = Promise<{ q?: string; category?: string; saved?: string; deleted?: string }>;

export default async function ProductsPage({ searchParams }: { searchParams: Search }) {
  await requireAdmin();
  const params = await searchParams;
  const categories = categoryOptions();
  const categoryId = categories.some((c) => c.id === Number(params.category)) ? Number(params.category) : undefined;
  const q = (params.q ?? "").trim();
  const products = listProducts({ categoryId, search: q });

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
                {products.map((p) => (
                  <tr key={p.id} className="row-link">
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
