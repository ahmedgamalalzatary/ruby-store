import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { closeDb, getDb, UserError } from "../src/db.ts";
import {
  buildTree,
  categoryPath,
  createCategory,
  deleteCategory,
  descendantIds,
  listCategories,
  updateCategory,
} from "../src/categories.ts";
import { createProduct, getProduct, listProducts, type ProductInput } from "../src/products.ts";
import { getOrder, normalizePhone, placeOrder, setOrderStatus } from "../src/orders.ts";
import { adminForSession, signIn, signOut } from "../src/auth.ts";

beforeEach(() => {
  process.env.DATABASE_PATH = ":memory:";
  closeDb();
});

afterEach(() => closeDb());

const cat = (name: string, parentId: number | null = null) =>
  createCategory({ name, parentId, sortOrder: 0, image: null });

const product = (categoryId: number, over: Partial<ProductInput> = {}) =>
  createProduct({
    name: "جراب",
    description: "",
    price: 200,
    comparePrice: null,
    stock: 5,
    categoryId,
    images: [],
    color: null,
    isActive: true,
    ...over,
  });

const customer = {
  customerName: "مريم",
  phone: "01012345678",
  governorate: "القاهرة",
  address: "شارع التحرير 12",
  notes: "",
};

describe("categories", () => {
  it("nests sub categories at any depth and walks the path back up", () => {
    const cases = cat("جرابات");
    const iphone = cat("جرابات آيفون", cases);
    const pro = cat("آيفون 15 برو", iphone);
    const all = listCategories();

    const [root] = buildTree(all);
    expect(root.name).toBe("جرابات");
    expect(root.children[0].children[0]).toMatchObject({ id: pro, depth: 2 });
    expect(descendantIds(all, cases).sort()).toEqual([cases, iphone, pro].sort());
    expect(categoryPath(all, pro).map((c) => c.id)).toEqual([cases, iphone, pro]);
  });

  it("refuses to move a category under itself or its own sub category", () => {
    const cases = cat("جرابات");
    const iphone = cat("جرابات آيفون", cases);
    const move = (parentId: number) => updateCategory(cases, { name: "جرابات", parentId, sortOrder: 0, image: null });
    expect(() => move(cases)).toThrow(UserError);
    expect(() => move(iphone)).toThrow(UserError);
  });

  it("deletes only empty categories", () => {
    const cases = cat("جرابات");
    const iphone = cat("جرابات آيفون", cases);
    product(iphone);
    expect(() => deleteCategory(cases)).toThrow(/الأقسام الفرعية/);
    expect(() => deleteCategory(iphone)).toThrow(/منتج/);
    const empty = cat("فاضي");
    deleteCategory(empty);
    expect(listCategories().some((c) => c.id === empty)).toBe(false);
  });
});

describe("products", () => {
  it("lists a main category together with everything in its sub categories", () => {
    const cases = cat("جرابات");
    const iphone = cat("جرابات آيفون", cases);
    const chargers = cat("شواحن");
    const a = product(iphone);
    const b = product(cases);
    product(chargers);
    expect(listProducts({ categoryId: cases }).map((p) => p.id).sort()).toEqual([a, b].sort());
  });

  it("keeps hidden products off the storefront list", () => {
    const c = cat("جرابات");
    product(c, { isActive: false });
    const shown = product(c);
    expect(listProducts({ activeOnly: true }).map((p) => p.id)).toEqual([shown]);
  });

  it("rejects an old price that is not above the price", () => {
    const c = cat("جرابات");
    expect(() => product(c, { comparePrice: 150 })).toThrow(UserError);
  });
});

describe("orders", () => {
  it("charges today's database price plus shipping and takes the stock", () => {
    const c = cat("جرابات");
    const p = product(c, { price: 250, stock: 5 });
    const id = placeOrder({ ...customer, items: [{ productId: p, quantity: 2 }] });
    const order = getOrder(id)!;
    expect(order).toMatchObject({ subtotal: 500, shipping: 50, total: 550, status: "new", item_count: 2 });
    expect(getProduct(p)!.stock).toBe(3);
  });

  it("refuses more than is in stock and leaves nothing behind", () => {
    const c = cat("جرابات");
    const p = product(c, { stock: 1 });
    expect(() => placeOrder({ ...customer, items: [{ productId: p, quantity: 2 }] })).toThrow(/المتاح/);
    expect(getProduct(p)!.stock).toBe(1);
    expect(Number(getDb().prepare("SELECT COUNT(*) n FROM orders").get()!.n)).toBe(0);
  });

  it("refuses hidden products", () => {
    const c = cat("جرابات");
    const p = product(c, { isActive: false });
    expect(() => placeOrder({ ...customer, items: [{ productId: p, quantity: 1 }] })).toThrow(UserError);
  });

  it("returns stock on cancel and takes it again when reopened", () => {
    const c = cat("جرابات");
    const p = product(c, { stock: 3 });
    const id = placeOrder({ ...customer, items: [{ productId: p, quantity: 2 }] });
    setOrderStatus(id, "cancelled");
    expect(getProduct(p)!.stock).toBe(3);
    setOrderStatus(id, "confirmed");
    expect(getProduct(p)!.stock).toBe(1);
    setOrderStatus(id, "shipped");
    expect(getProduct(p)!.stock).toBe(1);
  });

  it("will not reopen a cancelled order when the stock has gone", () => {
    const c = cat("جرابات");
    const p = product(c, { stock: 2 });
    const first = placeOrder({ ...customer, items: [{ productId: p, quantity: 2 }] });
    setOrderStatus(first, "cancelled");
    placeOrder({ ...customer, items: [{ productId: p, quantity: 2 }] });
    expect(() => setOrderStatus(first, "new")).toThrow(/لا يمكن إرجاع الطلب/);
    expect(getOrder(first)!.status).toBe("cancelled");
  });

  it("accepts Egyptian mobile numbers in the usual spellings", () => {
    expect(normalizePhone("010 1234 5678")).toBe("01012345678");
    expect(normalizePhone("+201112345678")).toBe("01112345678");
    expect(normalizePhone("٠١٢٣٤٥٦٧٨٩٠")).toBe("01234567890");
    expect(normalizePhone("0131234567")).toBeNull();
    expect(normalizePhone("0101234567")).toBeNull();
  });
});

describe("ERP sign-in", () => {
  beforeEach(() => {
    process.env.ADMIN_USERNAME = "admin";
    process.env.ADMIN_PASSWORD = "s3cret pass";
  });

  it("signs in with the .env username and password only", () => {
    expect(signIn("admin", "wrong")).toBeNull();
    expect(signIn("someone", "s3cret pass")).toBeNull();
    const token = signIn(" admin ", "s3cret pass");
    expect(token).toBeTruthy();
    expect(adminForSession(token!)).toEqual({ username: "admin" });
  });

  it("ends the session on sign-out and when the username changes", () => {
    const token = signIn("admin", "s3cret pass")!;
    process.env.ADMIN_USERNAME = "owner";
    expect(adminForSession(token)).toBeNull();
    process.env.ADMIN_USERNAME = "admin";
    signOut(token);
    expect(adminForSession(token)).toBeNull();
  });
});
