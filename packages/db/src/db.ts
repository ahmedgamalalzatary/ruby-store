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

export function getDb(): DatabaseSync {
  const h = holder.__rubyDb!;
  if (!h.db) {
    const file = databasePath();
    if (file !== ":memory:") mkdirSync(path.dirname(file), { recursive: true });
    const db = new DatabaseSync(file);
    db.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;");
    db.exec(SCHEMA);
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
