import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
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
import {
  createProduct,
  getProduct,
  listProducts,
  moveProduct,
  updateProduct,
  type ProductInput,
  type VariantInput,
} from "../src/products.ts";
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
    variants: [],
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

describe("product order", () => {
  const ids = (categoryId?: number) => listProducts({ categoryId }).map((p) => p.id);

  it("puts a new product last", () => {
    const c = cat("جرابات");
    const a = product(c);
    const b = product(c);
    const d = product(c);
    expect(ids(c)).toEqual([a, b, d]);
    expect(ids()).toEqual([a, b, d]);
  });

  it("moves a product on one page without changing the other pages", () => {
    const cases = cat("جرابات");
    const iphone = cat("جرابات آيفون", cases);
    const a = product(iphone);
    const b = product(iphone);
    const c = product(cases);

    moveProduct(c, cases, "up");
    expect(ids(cases)).toEqual([a, c, b]);
    expect(ids()).toEqual([a, b, c]);
    expect(ids(iphone)).toEqual([a, b]);

    moveProduct(a, iphone, "down");
    expect(ids(iphone)).toEqual([b, a]);
    expect(ids(cases)).toEqual([a, c, b]);

    moveProduct(c, null, "up");
    expect(ids()).toEqual([a, c, b]);
  });

  it("leaves the first product first and the last one last", () => {
    const c = cat("جرابات");
    const a = product(c);
    const b = product(c);
    moveProduct(a, c, "up");
    moveProduct(b, c, "down");
    expect(ids(c)).toEqual([a, b]);
  });

  it("counts hidden products, so the store keeps the order set in the ERP", () => {
    const c = cat("جرابات");
    const a = product(c);
    const hidden = product(c, { isActive: false });
    const b = product(c);
    moveProduct(b, c, "up");
    moveProduct(b, c, "up");
    expect(listProducts({ categoryId: c, activeOnly: true }).map((p) => p.id)).toEqual([b, a]);
    expect(ids(c)).toEqual([b, a, hidden]);
  });

  it("puts a product moved to another category last there, and last again if it comes back", () => {
    const x = cat("جرابات");
    const y = cat("شواحن");
    const a = product(x);
    const b = product(x);
    const c = product(y);
    moveProduct(b, x, "up");
    expect(ids(x)).toEqual([b, a]);

    const input = { ...getProduct(b)!, comparePrice: null, categoryId: y, variants: [], isActive: true };
    updateProduct(b, input);
    expect(ids(y)).toEqual([c, b]);
    updateProduct(b, { ...input, categoryId: x });
    expect(ids(x)).toEqual([a, b]);
  });

  it("gives a database from before ordering its old newest-first order", () => {
    const file = path.join(mkdtempSync(path.join(tmpdir(), "ruby-")), "old.db");
    process.env.DATABASE_PATH = file;
    closeDb();
    try {
      const c = cat("جرابات");
      const a = product(c);
      const b = product(c);
      getDb().exec("DROP TABLE product_positions");
      closeDb();
      expect(ids(c)).toEqual([b, a]);
      expect(ids()).toEqual([b, a]);
      const d = product(c);
      expect(ids(c)).toEqual([b, a, d]);
    } finally {
      closeDb();
      rmSync(path.dirname(file), { recursive: true, force: true });
    }
  });
});

const color = (name: string, over: Partial<VariantInput> = {}): VariantInput => ({
  id: null,
  name,
  hex: "#111111",
  price: 200,
  comparePrice: null,
  stock: 5,
  images: [],
  ...over,
});

describe("product colors", () => {
  it("takes the lowest price, the total stock and the first color's photos", () => {
    const c = cat("جرابات");
    const p = product(c, {
      price: 999,
      stock: 99,
      images: ["/media/ignored.jpg"],
      variants: [
        color("أسود", { price: 250, comparePrice: 300, stock: 2, images: ["/media/black.jpg"] }),
        color("كحلي", { price: 180, comparePrice: 220, stock: 3, images: ["/media/navy.jpg"] }),
      ],
    });
    const got = getProduct(p)!;
    expect(got).toMatchObject({ price: 180, compare_price: 220, stock: 5, images: ["/media/black.jpg"] });
    expect(got.variants.map((v) => [v.name, v.hex, v.price, v.stock])).toEqual([
      ["أسود", "#111111", 250, 2],
      ["كحلي", "#111111", 180, 3],
    ]);
    expect(listProducts()[0].variants).toHaveLength(2);
  });

  it("keeps a plain product without colors as it was", () => {
    const c = cat("جرابات");
    const p = product(c, { price: 200, stock: 4, images: ["/media/a.jpg"] });
    expect(getProduct(p)).toMatchObject({ price: 200, stock: 4, images: ["/media/a.jpg"], variants: [] });
  });

  it("updates kept colors in place, adds new ones and drops removed ones", () => {
    const c = cat("جرابات");
    const p = product(c, { variants: [color("أسود"), color("أحمر")] });
    const [black] = getProduct(p)!.variants;
    updateProduct(p, {
      name: "جراب",
      description: "",
      price: 0,
      comparePrice: null,
      stock: 0,
      categoryId: c,
      images: [],
      isActive: true,
      variants: [color("أسود مطفي", { id: black.id, stock: 9 }), color("أبيض", { stock: 1 })],
    });
    const after = getProduct(p)!.variants;
    expect(after.map((v) => v.name)).toEqual(["أسود مطفي", "أبيض"]);
    expect(after[0].id).toBe(black.id);
    expect(getProduct(p)!.stock).toBe(10);
  });

  it("rejects a color without a name, a bad shade, a repeated name or a wrong old price", () => {
    const c = cat("جرابات");
    expect(() => product(c, { variants: [color(" ")] })).toThrow(/اسم اللون/);
    expect(() => product(c, { variants: [color("أسود", { hex: "black" })] })).toThrow(UserError);
    expect(() => product(c, { variants: [color("أسود"), color("أسود")] })).toThrow(/مكرر/);
    expect(() => product(c, { variants: [color("أسود", { price: 200, comparePrice: 150 })] })).toThrow(UserError);
    expect(listProducts()).toHaveLength(0);
  });

  it("sells a color at its own price and takes that color's stock", () => {
    const c = cat("جرابات");
    const p = product(c, { name: "جراب روبي", variants: [color("أسود", { price: 250, stock: 3 }), color("كحلي")] });
    const [black, navy] = getProduct(p)!.variants;
    const id = placeOrder({
      ...customer,
      items: [
        { productId: p, variantId: black.id, quantity: 2 },
        { productId: p, variantId: navy.id, quantity: 1 },
      ],
    });
    const order = getOrder(id)!;
    expect(order.subtotal).toBe(700);
    expect(order.items.map((i) => [i.name, i.variant_id, i.price])).toEqual([
      ["جراب روبي - أسود", black.id, 250],
      ["جراب روبي - كحلي", navy.id, 200],
    ]);
    expect(getProduct(p)!.variants.map((v) => v.stock)).toEqual([1, 4]);
    expect(getProduct(p)!.stock).toBe(5);
  });

  it("needs a color of that product when the product has colors", () => {
    const c = cat("جرابات");
    const p = product(c, { variants: [color("أسود")] });
    const other = product(c, { variants: [color("أحمر")] });
    const foreign = getProduct(other)!.variants[0].id;
    expect(() => placeOrder({ ...customer, items: [{ productId: p, quantity: 1 }] })).toThrow(/اختار اللون/);
    expect(() => placeOrder({ ...customer, items: [{ productId: p, variantId: foreign, quantity: 1 }] })).toThrow(
      UserError,
    );
  });

  it("refuses more than the color has, even when other colors have stock", () => {
    const c = cat("جرابات");
    const p = product(c, { variants: [color("أسود", { stock: 1 }), color("كحلي", { stock: 9 })] });
    const [black] = getProduct(p)!.variants;
    expect(() => placeOrder({ ...customer, items: [{ productId: p, variantId: black.id, quantity: 2 }] })).toThrow(
      /المتاح/,
    );
  });

  it("returns a cancelled color to its own stock and takes it again when reopened", () => {
    const c = cat("جرابات");
    const p = product(c, { variants: [color("أسود", { stock: 3 }), color("كحلي", { stock: 3 })] });
    const [black] = getProduct(p)!.variants;
    const id = placeOrder({ ...customer, items: [{ productId: p, variantId: black.id, quantity: 2 }] });
    setOrderStatus(id, "cancelled");
    expect(getProduct(p)!.variants.map((v) => v.stock)).toEqual([3, 3]);
    expect(getProduct(p)!.stock).toBe(6);
    setOrderStatus(id, "new");
    expect(getProduct(p)!.variants.map((v) => v.stock)).toEqual([1, 3]);
    expect(getProduct(p)!.stock).toBe(4);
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
