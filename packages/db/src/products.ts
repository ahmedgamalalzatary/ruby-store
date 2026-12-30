import { getDb, UserError } from "./db.ts";
import { descendantIds, listCategories } from "./categories.ts";

export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  compare_price: number | null;
  stock: number;
  category_id: number;
  category_name: string;
  images: string[];
  /** A soft backdrop color for the photo tile, e.g. "#f6d5dc". */
  color: string | null;
  is_active: boolean;
  created_at: string;
}

export interface ProductInput {
  name: string;
  description: string;
  price: number;
  comparePrice: number | null;
  stock: number;
  categoryId: number;
  images: string[];
  color: string | null;
  isActive: boolean;
}

export type ProductSort = "new" | "price-asc" | "price-desc";

export interface ProductQuery {
  /** Includes the category's sub categories at any depth. */
  categoryId?: number;
  search?: string;
  sort?: ProductSort;
  /** The storefront passes true: hidden products never show there. */
  activeOnly?: boolean;
  inStockOnly?: boolean;
  excludeId?: number;
  limit?: number;
}

type Row = Record<string, unknown>;

const toProduct = (r: Row): Product => ({
  id: Number(r.id),
  name: String(r.name),
  description: String(r.description),
  price: Number(r.price),
  compare_price: r.compare_price === null ? null : Number(r.compare_price),
  stock: Number(r.stock),
  category_id: Number(r.category_id),
  category_name: String(r.category_name ?? ""),
  images: JSON.parse(String(r.images)) as string[],
  color: r.color === null ? null : String(r.color),
  is_active: Number(r.is_active) === 1,
  created_at: String(r.created_at),
});

const SELECT = `SELECT p.*, c.name AS category_name FROM products p JOIN categories c ON c.id = p.category_id`;

export function listProducts(q: ProductQuery = {}): Product[] {
  const where: string[] = [];
  const params: (string | number)[] = [];
  if (q.categoryId !== undefined) {
    const ids = descendantIds(listCategories(), q.categoryId);
    where.push(`p.category_id IN (${ids.map(() => "?").join(",")})`);
    params.push(...ids);
  }
  if (q.search?.trim()) {
    where.push("(p.name LIKE ? OR p.description LIKE ?)");
    const like = `%${q.search.trim()}%`;
    params.push(like, like);
  }
  if (q.activeOnly) where.push("p.is_active = 1");
  if (q.inStockOnly) where.push("p.stock > 0");
  if (q.excludeId !== undefined) {
    where.push("p.id <> ?");
    params.push(q.excludeId);
  }
  const order =
    q.sort === "price-asc" ? "p.price ASC, p.id DESC" : q.sort === "price-desc" ? "p.price DESC, p.id DESC" : "p.id DESC";
  let sql = `${SELECT}${where.length ? ` WHERE ${where.join(" AND ")}` : ""} ORDER BY ${order}`;
  if (q.limit) {
    sql += " LIMIT ?";
    params.push(q.limit);
  }
  return getDb()
    .prepare(sql)
    .all(...params)
    .map(toProduct);
}

export function getProduct(id: number): Product | null {
  const row = getDb().prepare(`${SELECT} WHERE p.id = ?`).get(id);
  return row ? toProduct(row) : null;
}

function checkInput(input: ProductInput) {
  const name = input.name.trim();
  if (!name) throw new UserError("اكتب اسم المنتج");
  if (!Number.isInteger(input.price) || input.price <= 0) throw new UserError("السعر لازم يكون رقم صحيح أكبر من صفر");
  if (input.comparePrice !== null && (!Number.isInteger(input.comparePrice) || input.comparePrice <= input.price))
    throw new UserError("السعر قبل الخصم لازم يكون أكبر من السعر الحالي، أو اتركه فاضي");
  if (!Number.isInteger(input.stock) || input.stock < 0) throw new UserError("الكمية لازم تكون صفر أو أكثر");
  if (!listCategories().some((c) => c.id === input.categoryId)) throw new UserError("اختر قسم المنتج");
  return name;
}

export function createProduct(input: ProductInput): number {
  const name = checkInput(input);
  const result = getDb()
    .prepare(
      `INSERT INTO products (name, description, price, compare_price, stock, category_id, images, color, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      name,
      input.description.trim(),
      input.price,
      input.comparePrice,
      input.stock,
      input.categoryId,
      JSON.stringify(input.images),
      input.color,
      input.isActive ? 1 : 0,
    );
  return Number(result.lastInsertRowid);
}

export function updateProduct(id: number, input: ProductInput) {
  if (!getProduct(id)) throw new UserError("المنتج غير موجود");
  const name = checkInput(input);
  getDb()
    .prepare(
      `UPDATE products SET name = ?, description = ?, price = ?, compare_price = ?, stock = ?, category_id = ?,
         images = ?, color = ?, is_active = ?, updated_at = datetime('now')
       WHERE id = ?`,
    )
    .run(
      name,
      input.description.trim(),
      input.price,
      input.comparePrice,
      input.stock,
      input.categoryId,
      JSON.stringify(input.images),
      input.color,
      input.isActive ? 1 : 0,
      id,
    );
}

/** Past orders keep their own copy of the name and price, so deleting a product leaves them intact. */
export function deleteProduct(id: number) {
  getDb().prepare("DELETE FROM products WHERE id = ?").run(id);
}
