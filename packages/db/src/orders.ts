// Orders come from the storefront's checkout (cash on delivery). Stock leaves when an order is placed
// and comes back if the order is cancelled.
import type { DatabaseSync } from "node:sqlite";
import { getDb, transaction, UserError } from "./db.ts";
import { syncProductSummary } from "./products.ts";
import { ORDER_STATUSES, SHIPPING_FEE, STATUS_LABELS, type OrderStatus } from "./format.ts";

export { ORDER_STATUSES, SHIPPING_FEE, STATUS_LABELS, type OrderStatus };
export const MAX_QUANTITY = 20;

export interface OrderItem {
  product_id: number | null;
  /** The color bought, or null for a product without colors (or a color since deleted). */
  variant_id: number | null;
  name: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: number;
  customer_name: string;
  phone: string;
  governorate: string;
  address: string;
  notes: string;
  status: OrderStatus;
  subtotal: number;
  shipping: number;
  total: number;
  created_at: string;
  item_count: number;
}

export interface OrderWithItems extends Order {
  items: OrderItem[];
}

export interface PlaceOrderInput {
  customerName: string;
  phone: string;
  governorate: string;
  address: string;
  notes: string;
  /** variantId is the chosen color; required for a product with colors. */
  items: { productId: number; variantId?: number | null; quantity: number }[];
}

/**
 * Where an order line's stock lives: its color, or the product itself. Null when the line's color was deleted
 * from a product that has colors, so there is nothing to give back or take.
 */
function stockOf(db: DatabaseSync, item: OrderItem): { stock: number } | null {
  if (item.product_id === null) return null;
  if (item.variant_id !== null) {
    const v = db.prepare("SELECT stock FROM product_variants WHERE id = ?").get(item.variant_id);
    return v ? { stock: Number(v.stock) } : null;
  }
  if (db.prepare("SELECT 1 FROM product_variants WHERE product_id = ? LIMIT 1").get(item.product_id)) return null;
  const p = db.prepare("SELECT stock FROM products WHERE id = ?").get(item.product_id);
  return p ? { stock: Number(p.stock) } : null;
}

/** Adds (or with a negative change, takes) stock for an order line, on its color when it has one. */
function moveStock(db: DatabaseSync, item: OrderItem, change: number) {
  if (!stockOf(db, item)) return;
  if (item.variant_id !== null) {
    db.prepare("UPDATE product_variants SET stock = stock + ? WHERE id = ?").run(change, item.variant_id);
    syncProductSummary(db, item.product_id!);
  } else {
    db.prepare("UPDATE products SET stock = stock + ? WHERE id = ?").run(change, item.product_id);
  }
}

type Row = Record<string, unknown>;

const toOrder = (r: Row): Order => ({
  id: Number(r.id),
  customer_name: String(r.customer_name),
  phone: String(r.phone),
  governorate: String(r.governorate),
  address: String(r.address),
  notes: String(r.notes),
  status: String(r.status) as OrderStatus,
  subtotal: Number(r.subtotal),
  shipping: Number(r.shipping),
  total: Number(r.total),
  created_at: String(r.created_at),
  item_count: Number(r.item_count ?? 0),
});

/** Egyptian mobile numbers: 01 then 9 digits (010, 011, 012, 015). Arabic-Indic digits are accepted. */
export function normalizePhone(raw: string): string | null {
  const western = raw.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[\s-]/g, "");
  const local = western.replace(/^(\+?20)/, "0");
  return /^01[0125]\d{8}$/.test(local) ? local : null;
}

/** Places an order at today's prices from the database (never prices sent by the browser). */
export function placeOrder(input: PlaceOrderInput): number {
  const name = input.customerName.trim();
  if (name.length < 2) throw new UserError("اكتب اسمك");
  const phone = normalizePhone(input.phone);
  if (!phone) throw new UserError("رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 01");
  if (!input.governorate.trim()) throw new UserError("اختر المحافظة");
  if (input.address.trim().length < 5) throw new UserError("اكتب العنوان بالتفصيل");

  // Merge repeated lines of the same product and color.
  const wanted = new Map<string, { productId: number; variantId: number | null; quantity: number }>();
  for (const item of input.items) {
    if (!Number.isInteger(item.quantity) || item.quantity < 1) throw new UserError("كمية غير صحيحة");
    const variantId = item.variantId ?? null;
    const key = `${item.productId}:${variantId ?? ""}`;
    const found = wanted.get(key);
    if (found) found.quantity += item.quantity;
    else wanted.set(key, { productId: item.productId, variantId, quantity: item.quantity });
  }
  if (wanted.size === 0) throw new UserError("السلة فاضية");

  return transaction((db) => {
    const lines: OrderItem[] = [];
    for (const { productId, variantId, quantity } of wanted.values()) {
      const p = db.prepare("SELECT id, name, price, stock, is_active FROM products WHERE id = ?").get(productId);
      if (!p || Number(p.is_active) !== 1) throw new UserError("منتج في السلة لم يعد متاحًا، احذفه وكمّل");
      const hasColors = db.prepare("SELECT 1 FROM product_variants WHERE product_id = ? LIMIT 1").get(productId);
      let name = String(p.name);
      let price = Number(p.price);
      let stock = Number(p.stock);
      if (hasColors) {
        const v =
          variantId === null
            ? undefined
            : db.prepare("SELECT name, price, stock FROM product_variants WHERE id = ? AND product_id = ?").get(
                variantId,
                productId,
              );
        if (!v) throw new UserError(`اختار اللون من «${p.name}» تاني، اللون اللي في السلة لم يعد متاحًا`);
        name = `${p.name} - ${v.name}`;
        price = Number(v.price);
        stock = Number(v.stock);
      } else if (variantId !== null) {
        throw new UserError(`«${p.name}» اتغيّر، احذفه من السلة وضيفه تاني`);
      }
      if (quantity > MAX_QUANTITY) throw new UserError(`أقصى كمية ${MAX_QUANTITY} قطعة من «${name}»`);
      if (stock < quantity)
        throw new UserError(stock === 0 ? `«${name}» خلص من المخزون` : `المتاح من «${name}» ${stock} قطعة بس`);
      lines.push({ product_id: productId, variant_id: hasColors ? variantId : null, name, price, quantity });
    }
    const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
    const order = db
      .prepare(
        `INSERT INTO orders (customer_name, phone, governorate, address, notes, subtotal, shipping, total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        name,
        phone,
        input.governorate.trim(),
        input.address.trim(),
        input.notes.trim(),
        subtotal,
        SHIPPING_FEE,
        subtotal + SHIPPING_FEE,
      );
    const orderId = Number(order.lastInsertRowid);
    const insertItem = db.prepare(
      "INSERT INTO order_items (order_id, product_id, variant_id, name, price, quantity) VALUES (?, ?, ?, ?, ?, ?)",
    );
    for (const l of lines) {
      insertItem.run(orderId, l.product_id, l.variant_id, l.name, l.price, l.quantity);
      moveStock(db, l, -l.quantity);
    }
    return orderId;
  });
}

export function listOrders(status?: OrderStatus): Order[] {
  const sql = `SELECT o.*, (SELECT COALESCE(SUM(quantity), 0) FROM order_items WHERE order_id = o.id) AS item_count
               FROM orders o ${status ? "WHERE o.status = ?" : ""} ORDER BY o.id DESC`;
  const stmt = getDb().prepare(sql);
  return (status ? stmt.all(status) : stmt.all()).map(toOrder);
}

export function orderCounts(): Record<OrderStatus, number> {
  const counts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<OrderStatus, number>;
  for (const r of getDb().prepare("SELECT status, COUNT(*) n FROM orders GROUP BY status").all())
    counts[String(r.status) as OrderStatus] = Number(r.n);
  return counts;
}

function itemsOf(db: DatabaseSync, orderId: number): OrderItem[] {
  return db
    .prepare("SELECT product_id, variant_id, name, price, quantity FROM order_items WHERE order_id = ? ORDER BY id")
    .all(orderId)
    .map((r) => ({
      product_id: r.product_id === null ? null : Number(r.product_id),
      variant_id: r.variant_id === null ? null : Number(r.variant_id),
      name: String(r.name),
      price: Number(r.price),
      quantity: Number(r.quantity),
    }));
}

export function getOrder(id: number): OrderWithItems | null {
  const db = getDb();
  const row = db.prepare("SELECT * FROM orders WHERE id = ?").get(id);
  if (!row) return null;
  const items = itemsOf(db, id);
  return { ...toOrder(row), item_count: items.reduce((s, i) => s + i.quantity, 0), items };
}

/** Moves an order to a new status. Cancelling returns its items to stock; reopening takes them again. */
export function setOrderStatus(id: number, status: OrderStatus) {
  if (!ORDER_STATUSES.includes(status)) throw new UserError("حالة غير معروفة");
  transaction((db) => {
    const row = db.prepare("SELECT status FROM orders WHERE id = ?").get(id);
    if (!row) throw new UserError("الطلب غير موجود");
    const from = String(row.status) as OrderStatus;
    if (from === status) return;
    const items = itemsOf(db, id);
    if (status === "cancelled") {
      for (const i of items) moveStock(db, i, i.quantity);
    } else if (from === "cancelled") {
      for (const i of items) {
        const have = stockOf(db, i);
        if (have && have.stock < i.quantity)
          throw new UserError(`لا يمكن إرجاع الطلب: المتاح من «${i.name}» ${have.stock} قطعة فقط`);
      }
      for (const i of items) moveStock(db, i, -i.quantity);
    }
    db.prepare("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id);
  });
}
