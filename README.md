# روبي ستور — Ruby Store

Online shop for phone cases and accessories (جرابات وإكسسوارات موبايل), with its own ERP.
Arabic, right-to-left, prices in Egyptian pounds, cash on delivery.

pnpm + Turborepo monorepo:

| Package | What | Port |
| --- | --- | --- |
| `apps/store` | Storefront (Next.js 16): home, all products, product pages, bag and checkout | 3000 |
| `apps/erp` | ERP (Next.js 16): sign-in, orders, products, categories | 3001 |
| `packages/db` | Shared data layer on SQLite (Node's built-in `node:sqlite`), seed script, tests | — |

Both apps use the same database file and photo folder: `data/` at the repo root (or `DATA_DIR`).

## Run it

Needs Node 22.13+ (Node 24 recommended) and pnpm.

```sh
pnpm install
cp .env.example .env      # then set ADMIN_USERNAME and ADMIN_PASSWORD
pnpm seed                 # sample categories, products and orders (only into an empty database)
pnpm dev                  # store on :3000, ERP on :3001
```

`pnpm seed --reset` wipes categories, products and orders and seeds again.

Other scripts: `pnpm build`, `pnpm start`, `pnpm typecheck`, `pnpm test`, `pnpm check` (typecheck + tests).

## Deploy (Docker)

`Dockerfile` builds one image per app (`--build-arg APP=store|erp`, Next.js standalone output) and
`compose.yaml` runs both, sharing one `data` volume for the database and photos. They listen on
`127.0.0.1:3110` (store) and `127.0.0.1:3111` (ERP), overridable with `STORE_PORT` / `ERP_PORT`;
put nginx (or any proxy) in front, passing `Host` and `X-Forwarded-Proto`, with
`client_max_body_size` of at least 12 MB on the ERP for photo uploads.

```sh
cp .env.example .env.production   # set ADMIN_USERNAME, ADMIN_PASSWORD, STORE_URL
docker compose --env-file .env.production up -d --build
```

To load the sample catalogue (no made-up orders) into the live volume, run the seed script with
plain Node, as the app's user:

```sh
docker run --rm --user 1000:1000 -v ruby-store_data:/data -e DATA_DIR=/data \
  -v "$PWD":/src:ro -w /src/packages/db node:24-alpine \
  node --disable-warning=ExperimentalWarning scripts/seed.ts --catalog-only
```

## Settings

Read from the repo root: `.env` locally, `.env.production` on the server (see `.env.example`).

- `ADMIN_USERNAME`, `ADMIN_PASSWORD` — the one ERP account, plain text. There is no sign-up.
  Changing the username signs everyone out.
- `DATA_DIR` — where `ruby.db` and `uploads/` live. Default `data/` at the repo root.
- `STORE_URL` — the storefront address, for the ERP's "open the store" links.

## How it works

- **Categories** are a tree of any depth: a main category (no parent) with sub categories under it,
  and sub categories of those. A product sits in any category; a category page on the store shows
  everything under it. Empty categories are hidden on the store. A category can be deleted only when
  it has no sub categories and no products.
- **Products** have a price, an optional old price (shows a discount), stock, up to 8 photos (the
  first is the main one), a tile color for the photo backdrop, "shown in store" and "best sellers"
  switches. Photos are stored in `data/uploads` and served at `/media/<file>` by both apps.
- **Orders** come from the store's checkout: name, mobile, governorate, address, notes. Prices are
  re-read from the database when the order is placed, never taken from the browser. Shipping is a
  flat 50 EGP (`SHIPPING_FEE` in `packages/db/src/format.ts`). Placing an order takes the stock;
  cancelling it in the ERP returns it, and reopening a cancelled order takes it again (refused if the
  stock is gone).
- The sample product pictures are drawn as SVG by `packages/db/scripts/art.ts`; replace them with real
  photos from the ERP.
