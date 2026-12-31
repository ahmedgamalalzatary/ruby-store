import type { DatabaseSync } from "node:sqlite";
import { getDb, transaction, UserError } from "./db.ts";
import { categoryPath, descendantIds, listCategories } from "./categories.ts";

/** One color of a product, with its own price, stock and photos. */
export interface Variant {
  id: number;
  name: string;
  /** The shade shown as a dot, e.g. "#1f2937". */
  hex: string;
  price: number;
  compare_price: number | null;
  stock: number;
  images: string[];
}

export interface Product {
  id: number;
  name: string;
  description: string;
  /** With colors: the lowest color price (and that color's old price), the total stock and the first color's photos. */
  price: number;
  compare_price: number | null;
  stock: number;
  category_id: number;
  category_name: string;
  images: string[];
  /** Empty for a product without colors. */
  variants: Variant[];
  is_active: boolean;
  created_at: string;
}

export interface VariantInput {
  /** An existing color of this product keeps its id; null adds a new one. */
  id: number | null;
  name: string;
  hex: string;
  price: number;
  comparePrice: number | null;
  stock: number;
  images: string[];
}

export interface ProductInput {
  name: string;
  description: string;
  /** Price, old price, stock and images are ignored when the product has colors. */
  price: number;
  comparePrice: number | null;
  stock: number;
  categoryId: number;
  images: string[];
  variants: VariantInput[];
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

const HEX = /^#[0-9a-f]{6}$/i;

const toVariant = (r: Row): Variant => ({
  id: Number(r.id),
  name: String(r.name),
  hex: String(r.hex),
  price: Number(r.price),
  compare_price: r.compare_price === null ? null : Number(r.compare_price),
  stock: Number(r.stock),
  images: JSON.parse(String(r.images)) as string[],
});

const toProduct = (r: Row, variants: Variant[]): Product => ({
  id: Number(r.id),
  name: String(r.name),
  description: String(r.description),
  price: Number(r.price),
  compare_price: r.compare_price === null ? null : Number(r.compare_price),
  stock: Number(r.stock),
  category_id: Number(r.category_id),
  category_name: String(r.category_name ?? ""),
  images: JSON.parse(String(r.images)) as string[],
  variants,
  is_active: Number(r.is_active) === 1,
  created_at: String(r.created_at),
});

const SELECT = `SELECT p.*, c.name AS category_name FROM products p JOIN categories c ON c.id = p.category_id`;

/** The colors of the given products, in their set order, grouped by product id. */
function variantsOf(db: DatabaseSync, productIds: number[]): Map<number, Variant[]> {
  const byProduct = new Map<number, Variant[]>(productIds.map((id) => [id, []]));
  if (productIds.length === 0) return byProduct;
  const rows = db
    .prepare(
      `SELECT * FROM product_variants WHERE product_id IN (${productIds.map(() => "?").join(",")})
       ORDER BY sort_order, id`,
    )
    .all(...productIds);
  for (const r of rows) byProduct.get(Number(r.product_id))?.push(toVariant(r));
  return byProduct;
}

function withVariants(db: DatabaseSync, rows: Row[]): Product[] {
  const variants = variantsOf(
    db,
    rows.map((r) => Number(r.id)),
  );
  return rows.map((r) => toProduct(r, variants.get(Number(r.id)) ?? []));
}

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
  // Each page keeps its own order (set in the ERP); products without a place there come last, oldest first.
  const placed = "pp.position IS NULL, pp.position, p.id";
  const order =
    q.sort === "price-asc" ? `p.price ASC, ${placed}` : q.sort === "price-desc" ? `p.price DESC, ${placed}` : placed;
  let sql = `${SELECT} LEFT JOIN product_positions pp ON pp.product_id = p.id AND pp.scope = ?
    ${where.length ? ` WHERE ${where.join(" AND ")}` : ""} ORDER BY ${order}`;
  params.unshift(q.categoryId ?? ALL_PRODUCTS);
  if (q.limit) {
    sql += " LIMIT ?";
    params.push(q.limit);
  }
  const db = getDb();
  return withVariants(db, db.prepare(sql).all(...params));
}

/** The scope of the «كل المنتجات» page in product_positions; every other scope is a category id. */
const ALL_PRODUCTS = 0;

/**
 * Moves a product one place up or down on one store page: «كل المنتجات» (categoryId null) or a category's
 * page. Hidden products keep their place too, so showing one again puts it back where it was.
 */
export function moveProduct(productId: number, categoryId: number | null, direction: "up" | "down") {
  const ids = listProducts({ categoryId: categoryId ?? undefined }).map((p) => p.id);
  const from = ids.indexOf(productId);
  const to = direction === "up" ? from - 1 : from + 1;
  if (from === -1 || to < 0 || to >= ids.length) return;
  [ids[from], ids[to]] = [ids[to], ids[from]];
  const scope = categoryId ?? ALL_PRODUCTS;
  transaction((db) => {
    db.prepare("DELETE FROM product_positions WHERE scope = ?").run(scope);
    const insert = db.prepare("INSERT INTO product_positions (scope, product_id, position) VALUES (?, ?, ?)");
    ids.forEach((id, i) => insert.run(scope, id, i + 1));
  });
}

export function getProduct(id: number): Product | null {
  const db = getDb();
  const row = db.prepare(`${SELECT} WHERE p.id = ?`).get(id);
  return row ? withVariants(db, [row])[0] : null;
}

function checkPrice(price: number, comparePrice: number | null, stock: number, of: string) {
  if (!Number.isInteger(price) || price <= 0) throw new UserError(`سعر ${of} لازم يكون رقم صحيح أكبر من صفر`);
  if (comparePrice !== null && (!Number.isInteger(comparePrice) || comparePrice <= price))
    throw new UserError(`السعر قبل الخصم لـ${of} لازم يكون أكبر من السعر الحالي، أو اتركه فاضي`);
  if (!Number.isInteger(stock) || stock < 0) throw new UserError(`كمية ${of} لازم تكون صفر أو أكثر`);
}

function checkInput(input: ProductInput) {
  const name = input.name.trim();
  if (!name) throw new UserError("اكتب اسم المنتج");
  if (!listCategories().some((c) => c.id === input.categoryId)) throw new UserError("اختر قسم المنتج");
  if (input.variants.length === 0) checkPrice(input.price, input.comparePrice, input.stock, "المنتج");
  const seen = new Set<string>();
  for (const v of input.variants) {
    const colorName = v.name.trim();
    if (!colorName) throw new UserError("اكتب اسم اللون لكل لون");
    if (seen.has(colorName)) throw new UserError(`اسم اللون «${colorName}» مكرر`);
    seen.add(colorName);
    if (!HEX.test(v.hex)) throw new UserError(`اختار درجة اللون «${colorName}»`);
    checkPrice(v.price, v.comparePrice, v.stock, `«${colorName}»`);
  }
  return name;
}

/** Puts a product's colors in place: keeps the ones whose ids are given, adds new ones, deletes the rest. */
function saveVariants(db: DatabaseSync, productId: number, variants: VariantInput[]) {
  const existing = new Set(
    db
      .prepare("SELECT id FROM product_variants WHERE product_id = ?")
      .all(productId)
      .map((r) => Number(r.id)),
  );
  const kept = new Set(variants.map((v) => v.id).filter((id): id is number => id !== null && existing.has(id)));
  const drop = db.prepare("DELETE FROM product_variants WHERE id = ?");
  for (const id of existing) if (!kept.has(id)) drop.run(id);

  const update = db.prepare(
    `UPDATE product_variants SET name = ?, hex = ?, price = ?, compare_price = ?, stock = ?, images = ?, sort_order = ?
     WHERE id = ?`,
  );
  const insert = db.prepare(
    `INSERT INTO product_variants (product_id, name, hex, price, compare_price, stock, images, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  variants.forEach((v, i) => {
    const values = [v.name.trim(), v.hex.toLowerCase(), v.price, v.comparePrice, v.stock, JSON.stringify(v.images), i];
    if (v.id !== null && kept.has(v.id)) update.run(...values, v.id);
    else insert.run(productId, ...values);
  });
}

/**
 * Copies a product's colors into its own price, old price, stock and photos, so lists, filters and the
 * home page offer work the same for products with and without colors. Does nothing without colors.
 */
export function syncProductSummary(db: DatabaseSync, productId: number) {
  const variants = variantsOf(db, [productId]).get(productId) ?? [];
  if (variants.length === 0) return;
  const cheapest = variants.reduce((low, v) => (v.price < low.price ? v : low));
  db.prepare("UPDATE products SET price = ?, compare_price = ?, stock = ?, images = ? WHERE id = ?").run(
    cheapest.price,
    cheapest.compare_price,
    variants.reduce((sum, v) => sum + v.stock, 0),
    JSON.stringify(variants[0].images),
    productId,
  );
}

function writeProduct(db: DatabaseSync, id: number | null, name: string, input: ProductInput): number {
  const values = [
    name,
    input.description.trim(),
    input.price,
    input.comparePrice,
    input.stock,
    input.categoryId,
    JSON.stringify(input.images),
    input.isActive ? 1 : 0,
  ];
  // With colors the price and stock columns are filled by syncProductSummary; give the checks a valid value meanwhile.
  if (input.variants.length > 0) values.splice(2, 3, 1, null, 0);
  if (id === null) {
    const result = db
      .prepare(
        `INSERT INTO products (name, description, price, compare_price, stock, category_id, images, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(...values);
    id = Number(result.lastInsertRowid);
  } else {
    db.prepare(
      `UPDATE products SET name = ?, description = ?, price = ?, compare_price = ?, stock = ?, category_id = ?,
         images = ?, is_active = ?, updated_at = datetime('now')
       WHERE id = ?`,
    ).run(...values, id);
  }
  // The pages it shows on: «كل المنتجات» and its category with every category above it. It forgets its place on
  // pages it left (so it comes last if it returns) and goes last on pages it is new to.
  const pages = [ALL_PRODUCTS, ...categoryPath(listCategories(), input.categoryId).map((c) => c.id)];
  db.prepare(
    `DELETE FROM product_positions WHERE product_id = ? AND scope NOT IN (${pages.map(() => "?").join(",")})`,
  ).run(id, ...pages);
  const last = db.prepare(
    `INSERT OR IGNORE INTO product_positions (scope, product_id, position)
     SELECT ?, ?, COALESCE(MAX(position), 0) + 1 FROM product_positions WHERE scope = ?`,
  );
  for (const scope of pages) last.run(scope, id, scope);
  saveVariants(db, id, input.variants);
  syncProductSummary(db, id);
  return id;
}

export function createProduct(input: ProductInput): number {
  const name = checkInput(input);
  return transaction((db) => writeProduct(db, null, name, input));
}

export function updateProduct(id: number, input: ProductInput) {
  if (!getProduct(id)) throw new UserError("المنتج غير موجود");
  const name = checkInput(input);
  transaction((db) => writeProduct(db, id, name, input));
}

/** Past orders keep their own copy of the name and price, so deleting a product leaves them intact. */
export function deleteProduct(id: number) {
  getDb().prepare("DELETE FROM products WHERE id = ?").run(id);
}
