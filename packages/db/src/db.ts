// One SQLite file (Node's built-in driver), opened once per process.
import { DatabaseSync } from "node:sqlite";
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS categories (
  id          INTEGER PRIMARY KEY,
  name        TEXT    NOT NULL,
  parent_id   INTEGER REFERENCES categories(id) ON DELETE RESTRICT,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  image       TEXT,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS categories_parent ON categories(parent_id);

CREATE TABLE IF NOT EXISTS products (
  id             INTEGER PRIMARY KEY,
  name           TEXT    NOT NULL,
  description    TEXT    NOT NULL DEFAULT '',
  price          INTEGER NOT NULL CHECK (price >= 0),
  compare_price  INTEGER CHECK (compare_price IS NULL OR compare_price >= 0),
  stock          INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  category_id    INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  images         TEXT    NOT NULL DEFAULT '[]',
  color          TEXT,
  is_active      INTEGER NOT NULL DEFAULT 1,
  created_at     TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at     TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS products_category ON products(category_id);

-- A product's colors, each with its own price, stock and photos. When a product has colors, its own
-- price, compare_price, stock and images are a summary kept in step by the db package.
CREATE TABLE IF NOT EXISTS product_variants (
  id             INTEGER PRIMARY KEY,
  product_id     INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  name           TEXT    NOT NULL,
  hex            TEXT    NOT NULL,
  price          INTEGER NOT NULL CHECK (price > 0),
  compare_price  INTEGER CHECK (compare_price IS NULL OR compare_price > price),
  stock          INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  images         TEXT    NOT NULL DEFAULT '[]',
  sort_order     INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS product_variants_product ON product_variants(product_id);

CREATE TABLE IF NOT EXISTS orders (
  id             INTEGER PRIMARY KEY,
  customer_name  TEXT    NOT NULL,
  phone          TEXT    NOT NULL,
  governorate    TEXT    NOT NULL,
  address        TEXT    NOT NULL,
  notes          TEXT    NOT NULL DEFAULT '',
  status         TEXT    NOT NULL DEFAULT 'new'
                 CHECK (status IN ('new','confirmed','shipped','delivered','cancelled')),
  subtotal       INTEGER NOT NULL,
  shipping       INTEGER NOT NULL,
  total          INTEGER NOT NULL,
  created_at     TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at     TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS orders_status ON orders(status);

CREATE TABLE IF NOT EXISTS order_items (
  id          INTEGER PRIMARY KEY,
  order_id    INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id  INTEGER REFERENCES products(id) ON DELETE SET NULL,
  name        TEXT    NOT NULL,
  price       INTEGER NOT NULL,
  quantity    INTEGER NOT NULL CHECK (quantity > 0)
);
CREATE INDEX IF NOT EXISTS order_items_order ON order_items(order_id);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash  TEXT    PRIMARY KEY,
  username    TEXT    NOT NULL,
  expires_at  INTEGER NOT NULL
);
`;

type Holder = { db?: DatabaseSync };
const holder = globalThis as unknown as { __rubyDb?: Holder };
holder.__rubyDb ??= {};

/** The folder both apps share for the database and uploaded photos: DATA_DIR, or `data/` at the repo root. */
export function dataDir(): string {
  if (process.env.DATA_DIR) return path.resolve(process.env.DATA_DIR);
  let dir = process.cwd();
  while (!existsSync(path.join(dir, "pnpm-workspace.yaml"))) {
    const parent = path.dirname(dir);
    if (parent === dir) return path.join(process.cwd(), "data");
    dir = parent;
  }
  return path.join(dir, "data");
}

/** The database file. DATABASE_PATH=":memory:" is for tests. */
function databasePath(): string {
  return process.env.DATABASE_PATH || path.join(dataDir(), "ruby.db");
}

/** Brings a database made by an older version up to date. Each step checks first, so it is safe to repeat. */
function migrate(db: DatabaseSync) {
  const itemColumns = db.prepare("PRAGMA table_info(order_items)").all().map((c) => String(c.name));
  if (!itemColumns.includes("variant_id")) {
    try {
      db.exec(
        "ALTER TABLE order_items ADD COLUMN variant_id INTEGER REFERENCES product_variants(id) ON DELETE SET NULL",
      );
    } catch (err) {
      // The store and the ERP start together; whichever is second finds the column already added.
      if (!String(err).includes("duplicate column")) throw err;
    }
  }

  // Where each product sits on each store page. scope 0 is «كل المنتجات», any other scope is a category id
  // (that category's page, sub categories included). A product with no row there comes last.
  const hasTable = (name: string) =>
    db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(name) !== undefined;
  if (!hasTable("product_positions")) {
    db.exec("BEGIN IMMEDIATE");
    try {
      if (!hasTable("product_positions")) {
        db.exec(`
          CREATE TABLE product_positions (
            scope       INTEGER NOT NULL,
            product_id  INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
            position    INTEGER NOT NULL,
            PRIMARY KEY (scope, product_id)
          );
          CREATE INDEX product_positions_product ON product_positions(product_id);
          -- Products from before ordering keep the order they had: newest first.
          WITH RECURSIVE up(category_id, scope) AS (
            SELECT id, id FROM categories
            UNION ALL
            SELECT up.category_id, c.parent_id FROM up JOIN categories c ON c.id = up.scope WHERE c.parent_id IS NOT NULL
          )
          INSERT INTO product_positions (scope, product_id, position)
            SELECT 0, id, ROW_NUMBER() OVER (ORDER BY id DESC) FROM products
            UNION ALL
            SELECT up.scope, p.id, ROW_NUMBER() OVER (PARTITION BY up.scope ORDER BY p.id DESC)
            FROM products p JOIN up ON up.category_id = p.category_id;
        `);
      }
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  }
}

export function getDb(): DatabaseSync {
  const h = holder.__rubyDb!;
  if (!h.db) {
    const file = databasePath();
    if (file !== ":memory:") mkdirSync(path.dirname(file), { recursive: true });
    const db = new DatabaseSync(file);
    db.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;");
    db.exec(SCHEMA);
    migrate(db);
    h.db = db;
  }
  return h.db;
}

/** Closes the connection, so the next getDb() opens a fresh one (tests use this with ":memory:"). */
export function closeDb() {
  const h = holder.__rubyDb!;
  h.db?.close();
  h.db = undefined;
}

/** Runs fn inside one write transaction; any throw rolls everything back. */
export function transaction<T>(fn: (db: DatabaseSync) => T): T {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn(db);
    db.exec("COMMIT");
    return result;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

/** A mistake the person can fix; its message is shown to them as is. */
export class UserError extends Error {}
