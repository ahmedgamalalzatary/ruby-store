import type { Metadata } from "next";
import Link from "next/link";
import { buildTree, descendantIds, flattenTree, listCategories, productCounts, type CategoryNode } from "@ruby/db";
import { requireAdmin } from "@/lib/session";
import { CategoryForm } from "./CategoryForm";
import { DeleteCategory } from "./DeleteCategory";

export const metadata: Metadata = { title: "الأقسام" };

type Search = Promise<{ edit?: string; parent?: string; saved?: string }>;

const SAVED: Record<string, string> = { new: "اتضاف القسم.", edit: "اتحفظ القسم.", deleted: "اتمسح القسم." };

export default async function CategoriesPage({ searchParams }: { searchParams: Search }) {
  await requireAdmin();
  const params = await searchParams;
  const categories = listCategories();
  const tree = buildTree(categories);
  const flat = flattenTree(tree);
  // Products in each category including everything under it.
  const direct = productCounts();
  const counts = new Map(
    categories.map((c) => [c.id, descendantIds(categories, c.id).reduce((s, id) => s + (direct.get(id) ?? 0), 0)]),
  );

  const editing = categories.find((c) => c.id === Number(params.edit)) ?? null;
  const parentId = categories.some((c) => c.id === Number(params.parent)) ? Number(params.parent) : null;
  const blocked = new Set(editing ? descendantIds(categories, editing.id) : []);
  const parents = flat.filter((c) => !blocked.has(c.id)).map((c) => ({ id: c.id, name: c.name, depth: c.depth }));

  return (
    <>
      <div className="head">
        <div>
          <h1>الأقسام</h1>
          <p>أقسام رئيسية وتحتها أقسام فرعية بأي عدد مستويات، زي «جرابات» وتحته «جرابات آيفون».</p>
        </div>
      </div>
      {params.saved && SAVED[params.saved] && (
        <p className="saved" role="status" style={{ marginBottom: 16 }}>
          {SAVED[params.saved]}
        </p>
      )}

      <div className="split">
        <section className="panel panel-pad">
          {tree.length === 0 ? (
            <div className="empty">
              <b>مفيش أقسام لسه</b>
              أضف أول قسم رئيسي من الفورم.
            </div>
          ) : (
            <Tree nodes={tree} counts={counts} editing={editing?.id} />
          )}
        </section>
        <section className="panel panel-pad" style={{ position: "sticky", top: 20 }}>
          <CategoryForm
            parents={parents}
            values={
              editing
                ? { ...editing }
                : { id: null, name: "", parent_id: parentId, sort_order: 0, image: null }
            }
          />
        </section>
      </div>
    </>
  );
}

function Tree({ nodes, counts, editing }: { nodes: CategoryNode[]; counts: Map<number, number>; editing?: number }) {
  return (
    <ul className="tree">
      {nodes.map((n) => {
        const products = counts.get(n.id) ?? 0;
        return (
          <li key={n.id}>
            <div className="cat-row" style={n.id === editing ? { background: "var(--ruby-soft)" } : undefined}>
              {n.image ? <img src={n.image} alt="" className="thumb" /> : <div className="thumb" />}
              <div className="grow">
                <span className="name">{n.name}</span>{" "}
                <span className={`level${n.depth === 0 ? " main" : ""}`}>{n.depth === 0 ? "رئيسي" : "فرعي"}</span>
                <div className="meta">
                  {products} منتج
                  {n.children.length > 0 && `، ${n.children.length} قسم فرعي`}
                </div>
              </div>
              <div className="actions" style={{ gap: 6 }}>
                <Link href={`/categories?parent=${n.id}`} className="btn btn-sm">
                  + فرعي
                </Link>
                <Link href={`/categories?edit=${n.id}`} className="btn btn-sm">
                  تعديل
                </Link>
                <DeleteCategory id={n.id} name={n.name} />
              </div>
            </div>
            {n.children.length > 0 && <Tree nodes={n.children} counts={counts} editing={editing} />}
          </li>
        );
      })}
    </ul>
  );
}
