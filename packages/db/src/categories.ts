// Categories form a tree of any depth: a main category has no parent, a sub category points at one.
import { getDb, UserError } from "./db.ts";

export interface Category {
  id: number;
  name: string;
  parent_id: number | null;
  sort_order: number;
  image: string | null;
}

export interface CategoryNode extends Category {
  depth: number;
  children: CategoryNode[];
}

export interface CategoryInput {
  name: string;
  parentId: number | null;
  sortOrder: number;
  image: string | null;
}

type Row = Record<string, unknown>;

const toCategory = (r: Row): Category => ({
  id: Number(r.id),
  name: String(r.name),
  parent_id: r.parent_id === null ? null : Number(r.parent_id),
  sort_order: Number(r.sort_order),
  image: r.image === null ? null : String(r.image),
});

/** Every category, ordered the way lists show them. */
export function listCategories(): Category[] {
  return getDb()
    .prepare("SELECT * FROM categories ORDER BY sort_order, name")
    .all()
    .map(toCategory);
}

export function getCategory(id: number): Category | null {
  const row = getDb().prepare("SELECT * FROM categories WHERE id = ?").get(id);
  return row ? toCategory(row) : null;
}

/** Nests a flat list into trees, keeping each level's order. Orphans (a missing parent) become roots. */
export function buildTree(categories: Category[]): CategoryNode[] {
  const nodes = new Map<number, CategoryNode>();
  for (const c of categories) nodes.set(c.id, { ...c, depth: 0, children: [] });
  const roots: CategoryNode[] = [];
  for (const c of categories) {
    const node = nodes.get(c.id)!;
    const parent = c.parent_id === null ? undefined : nodes.get(c.parent_id);
    if (parent) parent.children.push(node);
    else roots.push(node);
  }
  const setDepth = (list: CategoryNode[], depth: number) => {
    for (const n of list) {
      n.depth = depth;
      setDepth(n.children, depth + 1);
    }
  };
  setDepth(roots, 0);
  return roots;
}

/** The tree walked top to bottom, parents before their children (for indented lists and selects). */
export function flattenTree(roots: CategoryNode[]): CategoryNode[] {
  const out: CategoryNode[] = [];
  const walk = (list: CategoryNode[]) => {
    for (const n of list) {
      out.push(n);
      walk(n.children);
    }
  };
  walk(roots);
  return out;
}

/** The category and everything under it, at any depth. */
export function descendantIds(categories: Category[], id: number): number[] {
  const ids = [id];
  for (let i = 0; i < ids.length; i++) {
    for (const c of categories) if (c.parent_id === ids[i]) ids.push(c.id);
  }
  return ids;
}

/** From the main category down to this one. */
export function categoryPath(categories: Category[], id: number): Category[] {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const path: Category[] = [];
  let current = byId.get(id);
  while (current && path.length <= categories.length) {
    path.unshift(current);
    current = current.parent_id === null ? undefined : byId.get(current.parent_id);
  }
  return path;
}

function checkInput(input: CategoryInput, selfId?: number) {
  const name = input.name.trim();
  if (!name) throw new UserError("اكتب اسم القسم");
  if (input.parentId !== null) {
    const all = listCategories();
    if (!all.some((c) => c.id === input.parentId)) throw new UserError("القسم الرئيسي المختار غير موجود");
    if (selfId !== undefined && descendantIds(all, selfId).includes(input.parentId))
      throw new UserError("لا يمكن نقل القسم تحت نفسه أو تحت أحد أقسامه الفرعية");
  }
  return name;
}

export function createCategory(input: CategoryInput): number {
  const name = checkInput(input);
  const result = getDb()
    .prepare("INSERT INTO categories (name, parent_id, sort_order, image) VALUES (?, ?, ?, ?)")
    .run(name, input.parentId, input.sortOrder, input.image);
  return Number(result.lastInsertRowid);
}

export function updateCategory(id: number, input: CategoryInput) {
  if (!getCategory(id)) throw new UserError("القسم غير موجود");
  const name = checkInput(input, id);
  getDb()
    .prepare("UPDATE categories SET name = ?, parent_id = ?, sort_order = ?, image = ? WHERE id = ?")
    .run(name, input.parentId, input.sortOrder, input.image, id);
}

/** Deletes an empty category. One with sub categories or products must be emptied first. */
export function deleteCategory(id: number) {
  const db = getDb();
  const children = Number(db.prepare("SELECT COUNT(*) n FROM categories WHERE parent_id = ?").get(id)!.n);
  if (children > 0) throw new UserError("احذف الأقسام الفرعية أو انقلها أولاً");
  const products = Number(db.prepare("SELECT COUNT(*) n FROM products WHERE category_id = ?").get(id)!.n);
  if (products > 0) throw new UserError(`في هذا القسم ${products} منتج، انقلها لقسم آخر أولاً`);
  db.prepare("DELETE FROM categories WHERE id = ?").run(id);
  // Its page's product order goes with it, so a new category that gets the same id starts fresh.
  db.prepare("DELETE FROM product_positions WHERE scope = ?").run(id);
}

/** Products directly in each category (not counting sub categories). */
export function productCounts(): Map<number, number> {
  const rows = getDb().prepare("SELECT category_id, COUNT(*) n FROM products GROUP BY category_id").all();
  return new Map(rows.map((r) => [Number(r.category_id), Number(r.n)]));
}
