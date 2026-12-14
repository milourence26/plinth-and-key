# Plinth & Key Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build **Plinth & Key**, a copyright-safe, portfolio-ready full-stack e-commerce platform (responsive catalog, product detail, persistent cart, transactional checkout, and 1-click order management) backed by Express REST endpoints and MySQL.

**Architecture:** Clean monorepo (`client/` Vite + React + React Router + Tailwind CSS; `server/` Node.js + Express + `mysql2/promise` parameterized SQL + Zod validation). Express uses dependency-injected MySQL pools (`createApp(pool)`) for deterministic unit/API tests and real MySQL integration tests, while `npm run db:setup` applies `schema.sql` and idempotent `seed.sql` directly through `mysql2` without needing `mysql.exe` on PATH.

**Tech Stack:** React 19, Vite 6, React Router 7, Tailwind CSS 4, Lucide React, Node.js 24, Express 5, `mysql2/promise`, Zod, Vitest, Supertest, React Testing Library.

**Spec:** `C:\Users\Melloie\.gemini\antigravity\brain\56616e66-27ae-48af-b62a-e36cb227a671\2026-12-14-plinth-and-key-design.md` (copied into `docs/superpowers/specs/2026-12-14-plinth-and-key-design.md` in Task 1).

---

## Global Constraints

- **Required stack:** React, Node.js, Express.js, MySQL (`mysql2/promise` parameterized SQL; no ORM).
- **Environment:** Windows, Node.js `v24.22.0`, npm `11.6.2`; `mysql` CLI and Docker are not on PATH, so DB bootstrap MUST run via Node (`npm run db:setup`) supporting both `DB_HOST/PORT/USER/PASSWORD/NAME/SSL` and `DATABASE_URL`.
- **Target project path:** `C:\Users\Melloie\.gemini\antigravity\scratch\plinth-and-key`.
- **Brand & IP safety:** Brand name is **Plinth & Key**; all 12 products, copy, SKUs, and product images (`client/public/images/products/*.png`) must be 100% original with zero scraped external URLs or third-party logos; persistent demo bar reads `Portfolio Demo Store · Simulated Checkout · Live Express + MySQL Backend`.
- **Money & pricing:** All currency stored and calculated as integer cents (`INT UNSIGNED`). Free shipping at `>= 15000` cents (`$150.00`), otherwise `1200` cents (`$12.00`); demo tax is `Math.round(subtotalCents * 0.08)`.
- **Uniform API error envelope:** `{ error: { code, message, details } }` on all non-2xx responses.
- **No auth wall:** Checkout and `/admin/orders` are accessible in one click without login.
- **Visual palette:** Warm architectural minimalism — canvas `#F7F5F0`, surface `#FFFFFF`, primary ink `#1C1B18`, muted stone `#6B665C`, terracotta-walnut accent `#A85A34`.

## Review Focus

1. **Duplicate `productId` entries in one `POST /api/orders` payload** — must merge quantities per `productId` before checking stock and writing `order_items`, so splitting quantity across duplicate entries cannot bypass `stock_qty`. *(Pinned in Task 4)*
2. **Corrupted or stale `localStorage` cart** — malformed JSON in `plinth_key_cart_v1` must reset safely to `[]` without crashing React, and `409 INSUFFICIENT_STOCK` at checkout must surface per-item shortages with a 1-click "Sync Cart to Available Stock" action. *(Pinned in Tasks 7 & 9)*
3. **Concurrent / double-click checkout on the last unit in stock** — transactional `SELECT ... FOR UPDATE` must prevent negative stock on concurrent requests (one `201`, one `409`), and the checkout submit button must stay disabled while in flight. *(Pinned in Tasks 4 & 9)*
4. **Invalid / terminal order status transitions & double-cancel restock** — updating `delivered` or `cancelled`, or cancelling `shipped`, must return `409 INVALID_STATUS_TRANSITION` and must never restock `products.stock_qty` more than once. *(Pinned in Task 5)*
5. **Untrusted `sort` or wildcard/special-character `search` query params** — `GET /api/products` and `GET /api/orders` must allowlist `ORDER BY` clauses and escape/parameterize `LIKE` queries so invalid inputs never throw `500` or allow SQL injection. *(Pinned in Tasks 3 & 5)*

---

## File Structure

```text
C:\Users\Melloie\.gemini\antigravity\scratch\plinth-and-key\
├── package.json                          # Root scripts: dev, build, test, db:setup
├── .gitignore                            # node_modules, .env, dist, coverage
├── README.md                             # Portfolio documentation, architecture, API & setup
├── docs/superpowers/
│   ├── specs/2026-12-14-plinth-and-key-design.md
│   └── plans/2026-12-14-plinth-and-key-plan.md
├── server/
│   ├── package.json                      # Express, mysql2, zod, cors, dotenv, vitest, supertest
│   ├── .env.example                      # Local DB_* and cloud DATABASE_URL templates
│   ├── sql/
│   │   ├── schema.sql                    # categories, products, orders, order_items (InnoDB, utf8mb4)
│   │   └── seed.sql                      # Idempotent 5 categories, 12 products, 3 sample orders
│   ├── scripts/
│   │   └── setup-db.js                   # Node mysql2 runner: create DB (if allowed) + schema + seed
│   ├── src/
│   │   ├── index.js                      # Bootstraps pool & listens on PORT (default 4000)
│   │   ├── app.js                        # createApp(pool) Express factory
│   │   ├── config/env.js                 # parseDbConfig(env) & server config
│   │   ├── db/pool.js                    # createPool(dbConfig) mysql2/promise factory
│   │   ├── middleware/errorHandler.js    # AppError, notFoundHandler, errorHandler
│   │   ├── lib/pricing.js                # calculateOrderTotals(lineItems)
│   │   ├── lib/orderNumber.js            # generateOrderNumber(date, randomFn)
│   │   ├── validation/orderSchemas.js    # Zod schemas for checkout & status updates
│   │   ├── services/catalogService.js    # SQL queries + DTO mappers for categories & products
│   │   ├── services/orderService.js      # Transactional createOrder, listOrders, getOrder, updateOrderStatus
│   │   └── routes/
│   │       ├── health.js                 # GET /api/health
│   │       ├── catalog.js                # GET /api/categories, /api/products, /api/products/:slug
│   │       └── orders.js                 # POST/GET /api/orders, GET /api/orders/:orderNumber, PATCH .../status
│   └── tests/
│       ├── db-config.test.js             # Task 1
│       ├── health.test.js                # Task 2
│       ├── catalog.test.js               # Task 3
│       ├── checkout.test.js              # Task 4
│       └── orders-management.test.js     # Task 5
└── client/
    ├── package.json                      # React, React Router, Tailwind CSS, Lucide, Vitest, RTL
    ├── vite.config.js                    # Dev proxy /api -> http://localhost:4000 + Vitest jsdom config
    ├── index.html                        # Title + Google Fonts (Instrument Serif, Plus Jakarta Sans, JetBrains Mono)
    ├── public/images/products/           # 12 original generated PNGs
    └── src/
        ├── main.jsx                      # Router + CartProvider mount
        ├── index.css                     # Tailwind + warm architectural minimalism tokens
        ├── App.jsx                       # Route definitions (/, /products/:slug, /checkout, /orders/:orderNumber, /admin/orders)
        ├── lib/
        │   ├── format.js                 # formatCents, formatDate
        │   ├── api.js                    # Typed fetch helpers + ApiError
        │   └── api.test.js               # Task 6
        ├── context/
        │   ├── CartContext.jsx           # Persistent cart state + stock syncing
        │   └── CartContext.test.jsx      # Task 7
        ├── components/
        │   ├── Layout.jsx                # Demo banner + sticky nav + Cart badge + Footer
        │   ├── CartDrawer.jsx            # Slide-over cart + $150 free shipping bar
        │   ├── CartDrawer.test.jsx       # Task 7
        │   ├── ProductCard.jsx           # Product grid card + stock pill + quick add
        │   ├── StatusBadge.jsx           # Color-coded order status pill
        │   └── OrderDetailDrawer.jsx     # Order inspection + status transition & cancel/restock controls
        └── pages/
            ├── CatalogPage.jsx           # Hero + filters + search + sort + product grid
            ├── CatalogPage.test.jsx      # Task 8
            ├── ProductDetailPage.jsx     # Breadcrumb + image + qty stepper + specs table
            ├── ProductDetailPage.test.jsx # Task 8
            ├── CheckoutPage.jsx          # Shipping form + simulated payment + live summary + 409 sync
            ├── CheckoutPage.test.jsx     # Task 9
            ├── OrderConfirmationPage.jsx # Receipt + Manage This Order link
            ├── OrderManagementPage.jsx   # KPIs + status tabs + search + orders list + drawer
            └── OrderManagementPage.test.jsx # Task 10
```

---

## Tasks

### Task 1: Project Scaffold, MySQL Schema, Seed Data & DB Setup Script

**Files:**
- Create: `package.json`, `.gitignore`, `docs/superpowers/specs/2026-12-14-plinth-and-key-design.md`, `docs/superpowers/plans/2026-12-14-plinth-and-key-plan.md`
- Create: `server/package.json`, `server/.env.example`, `server/src/config/env.js`, `server/src/db/pool.js`
- Create: `server/sql/schema.sql`, `server/sql/seed.sql`, `server/scripts/setup-db.js`
- Test: `server/tests/db-config.test.js`

**Interfaces:**
- Consumes: None.
- Produces:
  - `parseDbConfig(env)` in `server/src/config/env.js` → `{ host, port, user, password, database, ssl, uri? }`
  - `createPool(dbConfig)` in `server/src/db/pool.js` → `mysql2/promise` pool instance
  - `server/sql/schema.sql` defining tables `categories`, `products`, `orders`, `order_items`
  - `server/sql/seed.sql` idempotently seeding 5 categories (`keyboards`, `desk-lighting`, `monitor-risers`, `desk-mats`, `audio-accessories`), 12 original products (1 with `stock_qty = 3`, 1 with `stock_qty = 0`), and 3 sample orders (`PK-20261210-1001` `delivered`, `PK-20261212-1002` `processing`, `PK-20261214-1003` `pending`)
  - `runDbSetup({ env, mysql })` exported from `server/scripts/setup-db.js` (also executable directly via `npm run db:setup`)

- [ ] **Step 1: Initialize repo & install server dependencies**
  Create `C:\Users\Melloie\.gemini\antigravity\scratch\plinth-and-key`, run `git init`, copy design doc & plan into `docs/superpowers/`, create root `package.json` (scripts: `dev`, `build`, `test`, `db:setup`), `.gitignore`, and `server/package.json` (`type: "module"`, deps: `express`, `mysql2`, `zod`, `cors`, `dotenv`; devDeps: `vitest`, `supertest`, `nodemon`), then run `npm install` in `server/`.

- [ ] **Step 2: Write the failing test in `server/tests/db-config.test.js`**
  ```js
  import { describe, it, expect } from 'vitest';
  import fs from 'node:fs';
  import path from 'node:path';
  import { parseDbConfig } from '../src/config/env.js';

  describe('parseDbConfig & SQL assets', () => {
    it('parses individual DB_* variables with defaults', () => {
      const cfg = parseDbConfig({ DB_USER: 'root', DB_PASSWORD: 'secret', DB_NAME: 'plinth_and_key' });
      expect(cfg).toMatchObject({ host: '127.0.0.1', port: 3306, user: 'root', password: 'secret', database: 'plinth_and_key', ssl: undefined });
    });

    it('parses DATABASE_URL and enables SSL when DB_SSL=true', () => {
      const cfg = parseDbConfig({ DATABASE_URL: 'mysql://u:p@cloud.db:4000/shop', DB_SSL: 'true' });
      expect(cfg).toMatchObject({ host: 'cloud.db', port: 4000, user: 'u', password: 'p', database: 'shop', ssl: { rejectUnauthorized: true } });
    });

    it('schema.sql defines all 4 tables with InnoDB and utf8mb4', () => {
      const sql = fs.readFileSync(path.resolve('sql/schema.sql'), 'utf8');
      for (const table of ['categories', 'products', 'orders', 'order_items']) {
        expect(sql).toMatch(new RegExp(`CREATE TABLE IF NOT EXISTS\\s+${table}`, 'i'));
      }
      expect(sql).toMatch(/price_cents\s+INT UNSIGNED/i);
      expect(sql).toMatch(/ENGINE=InnoDB/i);
    });

    it('seed.sql defines 5 categories, 12 products (including qty 3 and qty 0), and 3 sample orders', () => {
      const sql = fs.readFileSync(path.resolve('sql/seed.sql'), 'utf8');
      expect(sql).toMatch(/PK-20261210-1001/);
      expect(sql).toMatch(/PK-20261212-1002/);
      expect(sql).toMatch(/PK-20261214-1003/);
      const skuMatches = sql.match(/PK-[A-Z]{2,4}-\d{3}/g) || [];
      expect(new Set(skuMatches).size).toBe(12);
    });
  });
  ```

- [ ] **Step 3: Run test to verify it fails**
  Run: `npm test -- db-config.test.js` (in `server/`)
  Expected: FAIL (`Cannot find module '../src/config/env.js'`).

- [ ] **Step 4: Implement `server/src/config/env.js`, `server/src/db/pool.js`, `server/.env.example`, `server/sql/schema.sql`, `server/sql/seed.sql`, and `server/scripts/setup-db.js`**
  - `parseDbConfig(env)` parses `DATABASE_URL` via `new URL()` if present, else falls back to `DB_HOST` (`127.0.0.1`), `DB_PORT` (`3306`), `DB_USER` (`root`), `DB_PASSWORD` (`""`), `DB_NAME` (`plinth_and_key`); enables `{ rejectUnauthorized: true }` when `DB_SSL === 'true'` or `ssl=true` in URL.
  - `schema.sql` creates `categories`, `products`, `orders`, `order_items` matching Section 5.3 of the spec exactly (foreign keys, indexes, `ENUM('pending','paid','processing','shipped','delivered','cancelled')`).
  - `seed.sql` uses `INSERT INTO ... ON DUPLICATE KEY UPDATE` for 5 categories, 12 original Plinth & Key products with realistic specs JSON, image paths `/images/products/<slug>.png`, `stock_qty = 3` on one product and `stock_qty = 0` on one product, and `INSERT IGNORE` for the 3 sample orders + their `order_items`.
  - `setup-db.js` connects via `mysql2/promise` (`multipleStatements: true`), executes `CREATE DATABASE IF NOT EXISTS`, selects the DB, executes `schema.sql` then `seed.sql`, and prints a clear summary (or friendly credential hint if `ER_ACCESS_DENIED_ERROR` / `ECONNREFUSED`).

- [ ] **Step 5: Run test to verify it passes**
  Run: `npm test -- db-config.test.js` (in `server/`)
  Expected: PASS (4/4 tests).

- [ ] **Step 6: Commit**
  `git add . && git commit -m "feat: scaffold repo, MySQL schema, seed data, and DB setup script"`

---

### Task 2: Express App Foundation, Uniform Error Envelope & Health Endpoint

**Files:**
- Create: `server/src/middleware/errorHandler.js`
- Create: `server/src/routes/health.js`
- Create: `server/src/app.js`
- Create: `server/src/index.js`
- Test: `server/tests/health.test.js`

**Interfaces:**
- Consumes: `parseDbConfig`, `createPool` (Task 1)
- Produces:
  - `AppError(statusCode, code, message, details = [])` in `server/src/middleware/errorHandler.js`
  - `createApp(pool, { corsOrigin } = {})` in `server/src/app.js` → Express `app`
  - `GET /api/health` → `200 { status: "ok", database: "connected" }` or `503 { error: { code: "DB_UNAVAILABLE", message, details: [] } }`

- [ ] **Step 1: Write the failing test in `server/tests/health.test.js`**
  ```js
  import { describe, it, expect, vi } from 'vitest';
  import request from 'supertest';
  import { createApp } from '../src/app.js';

  describe('GET /api/health & error envelope', () => {
    it('returns 200 when MySQL responds to SELECT 1', async () => {
      const pool = { query: vi.fn().mockResolvedValue([[{ ok: 1 }]]) };
      const res = await request(createApp(pool)).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: 'ok', database: 'connected' });
    });

    it('returns 503 with uniform error envelope when DB is unreachable', async () => {
      const pool = { query: vi.fn().mockRejectedValue(new Error('ECONNREFUSED')) };
      const res = await request(createApp(pool)).get('/api/health');
      expect(res.status).toBe(503);
      expect(res.body).toEqual({
        error: { code: 'DB_UNAVAILABLE', message: 'Database connection failed', details: [] },
      });
    });

    it('returns 404 NOT_FOUND for unknown API routes', async () => {
      const pool = { query: vi.fn() };
      const res = await request(createApp(pool)).get('/api/does-not-exist');
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('NOT_FOUND');
    });
  });
  ```

- [ ] **Step 2: Run test to verify it fails**
  Run: `npm test -- health.test.js` (in `server/`)
  Expected: FAIL (`Cannot find module '../src/app.js'`).

- [ ] **Step 3: Implement `errorHandler.js`, `routes/health.js`, `app.js`, and `index.js`**
  - `AppError` extends `Error` with `statusCode`, `code`, `details`.
  - `errorHandler` maps `AppError` to `{ error: { code, message, details } }`, malformed JSON syntax errors to `400 INVALID_JSON`, and unexpected errors to `500 INTERNAL_ERROR`.
  - `createApp(pool)` registers `cors`, `express.json({ limit: '100kb' })`, `/api/health`, `notFoundHandler`, and `errorHandler`.
  - `index.js` loads `dotenv`, calls `parseDbConfig(process.env)` + `createPool()`, and listens on `process.env.PORT || 4000`.

- [ ] **Step 4: Run test to verify it passes**
  Run: `npm test -- health.test.js` (in `server/`)
  Expected: PASS (3/3 tests).

- [ ] **Step 5: Commit**
  `git add server/src server/tests/health.test.js && git commit -m "feat: add Express app factory, uniform error envelope, and health endpoint"`

---

### Task 3: Catalog REST Endpoints (`GET /api/categories`, `GET /api/products`, `GET /api/products/:slug`)

**Files:**
- Create: `server/src/services/catalogService.js`
- Create: `server/src/routes/catalog.js`
- Modify: `server/src/app.js` (mount catalog router at `/api`)
- Test: `server/tests/catalog.test.js`

**Interfaces:**
- Consumes: `AppError` (Task 2), `pool.query(sql, params)`
- Produces:
  - `GET /api/categories` → `200 { categories: [{ id, slug, name, description, sortOrder, productCount }] }`
  - `GET /api/products?category&search&sort&inStock` → `200 { products: [{ id, sku, slug, name, tagline, description, specs, priceCents, stockQty, imageUrl, featured, categoryId, categorySlug, categoryName }] }`
  - `GET /api/products/:slug` → `200 { product: { ...sameProductDto } }` or `404 PRODUCT_NOT_FOUND`

- [ ] **Step 1: Write the failing test in `server/tests/catalog.test.js`**
  Tests cover:
  1. `GET /api/categories` returns mapped categories with numeric `productCount`.
  2. `GET /api/products?category=keyboards&search=tactile&sort=price_asc&inStock=true` binds parameterized `WHERE` clauses (`c.slug = ?`, `LIKE ?`, `p.stock_qty > 0`) and `ORDER BY p.price_cents ASC`.
  3. **Review Focus #5:** `GET /api/products?sort=DROP%20TABLE&search=100%25_desk` falls back safely to default featured sort (`p.featured DESC, p.id ASC`) and escapes `%` / `_` literals in the bound `LIKE` parameter (`%100\%\_desk%`).
  4. `GET /api/products/:slug` returns parsed `specs` object for existing slug and `404 PRODUCT_NOT_FOUND` when no row is found.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npm test -- catalog.test.js` (in `server/`)
  Expected: FAIL (`404 NOT_FOUND`).

- [ ] **Step 3: Implement `catalogService.js`, `routes/catalog.js`, and mount in `app.js`**
  - Define explicit `SORT_MAP` (`featured`, `price_asc`, `price_desc`, `newest`); unknown `sort` values fall back to `SORT_MAP.featured`.
  - Escape `%`, `_`, and `\` before wrapping `search.trim()` in `%...%` for `LIKE ? ESCAPE '\\'`.
  - Map MySQL snake_case rows to camelCase DTOs and parse `specs_json` cleanly whether mysql2 returns a string or parsed object.

- [ ] **Step 4: Run test to verify it passes**
  Run: `npm test -- catalog.test.js` (in `server/`)
  Expected: PASS.

- [ ] **Step 5: Commit**
  `git add server/src server/tests/catalog.test.js && git commit -m "feat: add catalog categories and products REST endpoints"`

---

### Task 4: Transactional Checkout & Order Creation (`POST /api/orders`)

**Files:**
- Create: `server/src/lib/pricing.js`
- Create: `server/src/lib/orderNumber.js`
- Create: `server/src/validation/orderSchemas.js`
- Create: `server/src/services/orderService.js`
- Create: `server/src/routes/orders.js`
- Modify: `server/src/app.js` (mount orders router at `/api/orders`)
- Test: `server/tests/checkout.test.js`

**Interfaces:**
- Consumes: `AppError` (Task 2), `pool.getConnection()` (`beginTransaction`, `query`, `commit`, `rollback`, `release`)
- Produces:
  - `calculateOrderTotals(items)` in `server/src/lib/pricing.js` → `{ subtotalCents, shippingCents, taxCents, totalCents }` (`FREE_SHIPPING_THRESHOLD_CENTS = 15000`, `FLAT_SHIPPING_CENTS = 1200`, `TAX_RATE = 0.08`)
  - `generateOrderNumber(date = new Date())` → `PK-YYYYMMDD-XXXX`
  - `createOrderSchema` and `updateOrderStatusSchema` in `server/src/validation/orderSchemas.js`
  - `POST /api/orders` → `201 { order: OrderDto }` (with `items: OrderItemDto[]`), `400 VALIDATION_ERROR`, `404 PRODUCT_NOT_FOUND`, or `409 INSUFFICIENT_STOCK` (`details: [{ productId, productName, requested, available }]`)

- [ ] **Step 1: Write the failing test in `server/tests/checkout.test.js`**
  Tests cover:
  1. `calculateOrderTotals` unit assertions: `$149.99` (`14999`) charges `1200` shipping + `1200` tax; `$150.00` (`15000`) charges `0` shipping + `1200` tax (`totalCents: 16200`).
  2. `POST /api/orders` happy path: acquires connection, runs `BEGIN`, locks products with `SELECT ... FOR UPDATE`, decrements stock, inserts `orders` (`status: 'pending'`) and `order_items` snapshots, commits, releases connection, returns `201` with `orderNumber` matching `/^PK-\d{8}-[A-Z0-9]{4}$/`.
  3. **Review Focus #1:** Duplicate `productId` items (`[{ productId: 1, quantity: 2 }, { productId: 1, quantity: 3 }]`) when `stock_qty = 4` merges quantities to `5`, rolls back transaction, and returns `409 INSUFFICIENT_STOCK` with `details: [{ productId: 1, productName: '...', requested: 5, available: 4 }]`.
  4. **Review Focus #3:** Simulated race / stock depletion returns `409 INSUFFICIENT_STOCK` and guarantees `rollback()` + `release()` are called (never commits partial decrements).
  5. Invalid payload (empty `items`, bad email, quantity `0` or `21`) returns `400 VALIDATION_ERROR` with field details before touching MySQL.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npm test -- checkout.test.js` (in `server/`)
  Expected: FAIL (`Cannot find module '../src/lib/pricing.js'`).

- [ ] **Step 3: Implement `pricing.js`, `orderNumber.js`, `orderSchemas.js`, `orderService.js` (`createOrder`), `routes/orders.js`, and mount in `app.js`**
  - Merge duplicate `productId` entries into a sorted `Map<productId, quantity>` (sorted by ID to prevent MySQL deadlocks on `FOR UPDATE`).
  - Lock rows with `SELECT id, sku, name, price_cents, stock_qty FROM products WHERE id IN (...) ORDER BY id ASC FOR UPDATE`.
  - Compute authoritative totals server-side via `calculateOrderTotals`; never trust client totals.
  - Wrap transaction in `try { ... await conn.commit(); } catch (err) { await conn.rollback(); throw err; } finally { conn.release(); }`.

- [ ] **Step 4: Run test to verify it passes**
  Run: `npm test -- checkout.test.js` (in `server/`)
  Expected: PASS.

- [ ] **Step 5: Commit**
  `git add server/src server/tests/checkout.test.js && git commit -m "feat: add transactional checkout and order creation endpoint"`

---

### Task 5: Order Listing, Detail & Status Management Endpoints

**Files:**
- Modify: `server/src/services/orderService.js` (add `listOrders`, `getOrderByNumber`, `updateOrderStatus`)
- Modify: `server/src/routes/orders.js` (add `GET /`, `GET /:orderNumber`, `PATCH /:orderNumber/status`)
- Test: `server/tests/orders-management.test.js`

**Interfaces:**
- Consumes: `orderSchemas.js`, `AppError`, `pool`
- Produces:
  - `ALLOWED_STATUS_TRANSITIONS` map:
    - `pending` → `['paid', 'processing', 'cancelled']`
    - `paid` → `['processing', 'shipped', 'cancelled']`
    - `processing` → `['shipped', 'delivered', 'cancelled']`
    - `shipped` → `['delivered']`
    - `delivered` → `[]`
    - `cancelled` → `[]`
  - `GET /api/orders?status&search` → `200 { orders: OrderSummaryDto[], summary: { totalOrders, grossRevenueCents, countsByStatus: { pending, paid, processing, shipped, delivered, cancelled } } }`
  - `GET /api/orders/:orderNumber` → `200 { order: OrderDto }` or `404 ORDER_NOT_FOUND`
  - `PATCH /api/orders/:orderNumber/status` (`{ status }`) → `200 { order: OrderDto }`, `400 VALIDATION_ERROR`, `404 ORDER_NOT_FOUND`, or `409 INVALID_STATUS_TRANSITION`

- [ ] **Step 1: Write the failing test in `server/tests/orders-management.test.js`**
  Tests cover:
  1. `GET /api/orders` returns newest-first orders with `itemCount` plus `summary` (`grossRevenueCents` excludes `cancelled` orders).
  2. **Review Focus #5:** `GET /api/orders?status=pending&search=PK-2026_100%25` safely escapes `LIKE` wildcards and rejects invalid `status` filter with `400 VALIDATION_ERROR`.
  3. `GET /api/orders/:orderNumber` returns full order + `items` array, or `404 ORDER_NOT_FOUND`.
  4. `PATCH /api/orders/PK-20261214-1003/status` transitioning `pending` → `cancelled` locks the order row (`FOR UPDATE`), restores each `order_items.quantity` back to `products.stock_qty` inside the transaction, updates status to `cancelled`, and commits.
  5. **Review Focus #4:** Attempting `cancelled` → `cancelled`, `delivered` → `cancelled`, or `shipped` → `cancelled` rolls back and returns `409 INVALID_STATUS_TRANSITION` with zero stock increments.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npm test -- orders-management.test.js` (in `server/`)
  Expected: FAIL (`404 NOT_FOUND`).

- [ ] **Step 3: Implement `listOrders`, `getOrderByNumber`, and `updateOrderStatus` in `orderService.js` and wire routes in `orders.js`**
  - `updateOrderStatus` runs inside a transaction with `SELECT * FROM orders WHERE order_number = ? FOR UPDATE`, checks `ALLOWED_STATUS_TRANSITIONS[order.status].includes(nextStatus)`, and only restocks when `nextStatus === 'cancelled'` from `['pending', 'paid', 'processing']`.

- [ ] **Step 4: Run full server test suite**
  Run: `npm test` (in `server/`)
  Expected: PASS (all server test files green).

- [ ] **Step 5: Commit**
  `git add server/src server/tests/orders-management.test.js && git commit -m "feat: add order listing, detail, and transactional status/restock endpoints"`

---

### Task 6: Original Product Imagery & Frontend Foundation (`client/`)

**Files:**
- Create: `client/package.json`, `client/vite.config.js`, `client/index.html`, `client/src/index.css`, `client/src/main.jsx`
- Create: `client/public/images/products/*.png` (12 original generated product images matching the 12 seeded product slugs)
- Create: `client/src/lib/format.js`, `client/src/lib/api.js`
- Test: `client/src/lib/api.test.js`

**Interfaces:**
- Consumes: Server REST API at `/api/*` (Tasks 2–5)
- Produces:
  - `formatCents(cents)` → `"$149.00"`, `formatDate(iso)` → readable short date
  - `ApiError` (`status`, `code`, `message`, `details`)
  - `api.getCategories()`, `api.getProducts(params)`, `api.getProduct(slug)`, `api.createOrder(payload)`, `api.getOrders(params)`, `api.getOrder(orderNumber)`, `api.updateOrderStatus(orderNumber, status)`

- [ ] **Step 1: Scaffold `client/` and generate the 12 original product images**
  - Initialize Vite + React (`client/package.json` with `react`, `react-dom`, `react-router-dom`, `lucide-react`, `tailwindcss`, `@tailwindcss/vite`; devDeps: `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`) and run `npm install` in `client/`.
  - Configure `client/vite.config.js` with `/api` proxy to `http://localhost:4000` and `test: { environment: 'jsdom', setupFiles: './src/test/setup.js' }`.
  - Generate 12 cohesive studio product photos on warm alabaster/stone backdrops using `image-generator` (matching the exact 12 seeded slugs in `server/sql/seed.sql`) and save them to `client/public/images/products/<slug>.png`.

- [ ] **Step 2: Write the failing test in `client/src/lib/api.test.js`**
  Tests cover:
  1. `formatCents(0)` → `"$0.00"`, `formatCents(14999)` → `"$149.99"`.
  2. `api.getProducts({ category: 'keyboards', search: 'brass', inStock: true })` calls `/api/products?category=keyboards&search=brass&inStock=true`.
  3. Non-2xx response with `{ error: { code: 'INSUFFICIENT_STOCK', message: '...', details: [...] } }` throws `ApiError` preserving `status`, `code`, and `details`.

- [ ] **Step 3: Run test to verify it fails**
  Run: `npm test -- src/lib/api.test.js` (in `client/`)
  Expected: FAIL (`Cannot find module './format.js'`).

- [ ] **Step 4: Implement `index.html`, `src/index.css`, `src/lib/format.js`, `src/lib/api.js`, and `src/test/setup.js`**
  - Load `Instrument Serif`, `Plus Jakarta Sans`, and `JetBrains Mono` in `index.html`; define warm architectural minimalism theme variables (`#F7F5F0`, `#FFFFFF`, `#1C1B18`, `#6B665C`, `#A85A34`) in `src/index.css`.

- [ ] **Step 5: Run test to verify it passes**
  Run: `npm test -- src/lib/api.test.js` (in `client/`)
  Expected: PASS.

- [ ] **Step 6: Commit**
  `git add client && git commit -m "feat: scaffold React client, theme tokens, API helpers, and original product imagery"`

---

### Task 7: Persistent Cart State (`CartContext`), Global Shell & Slide-Over Cart Drawer

**Files:**
- Create: `client/src/context/CartContext.jsx`
- Create: `client/src/components/Layout.jsx`
- Create: `client/src/components/CartDrawer.jsx`
- Test: `client/src/context/CartContext.test.jsx`, `client/src/components/CartDrawer.test.jsx`

**Interfaces:**
- Consumes: `formatCents` (Task 6)
- Produces:
  - `CartProvider`, `useCart()` returning `{ items, itemCount, subtotalCents, isDrawerOpen, openDrawer, closeDrawer, addItem(product, qty = 1), updateQuantity(productId, qty), removeItem(productId), syncWithShortages(shortages), clearCart }`
  - `Layout` component rendering the demo notice strip (`Portfolio Demo Store · Simulated Checkout · Live Express + MySQL Backend`), sticky header (`PLINTH & KEY`, `Shop`, `Order Management`, Cart button with live badge), `<Outlet />`, `CartDrawer`, and footer.

- [ ] **Step 1: Write the failing tests in `CartContext.test.jsx` and `CartDrawer.test.jsx`**
  Tests cover:
  1. `addItem` adds product, increments quantity up to `stockQty` cap, persists to `localStorage` under `plinth_key_cart_v1`, and calculates `itemCount` + `subtotalCents`.
  2. **Review Focus #2:** Initializing `CartProvider` when `localStorage.getItem('plinth_key_cart_v1')` contains `"{corrupt-json"` recovers cleanly with `items: []` and does not throw.
  3. `syncWithShortages([{ productId: 1, available: 2 }, { productId: 2, available: 0 }])` clamps product `1` to qty `2` and removes product `2`.
  4. `CartDrawer` shows remaining dollars to free shipping (`$150.00` threshold), shows `"Free shipping unlocked"` at `>= $150.00`, supports `+`/`-`/Remove, and links to `/checkout`.

- [ ] **Step 2: Run tests to verify they fail**
  Run: `npm test -- src/context/CartContext.test.jsx src/components/CartDrawer.test.jsx` (in `client/`)
  Expected: FAIL (`Cannot find module`).

- [ ] **Step 3: Implement `CartContext.jsx`, `Layout.jsx`, and `CartDrawer.jsx`**
  - Use a pure reducer for cart actions and wrap `localStorage.getItem`/`setItem` in `try/catch` validating parsed arrays.
  - Ensure accessible drawer markup (`role="dialog"`, `aria-modal="true"`, Escape key & backdrop click to close).

- [ ] **Step 4: Run tests to verify they pass**
  Run: `npm test -- src/context/CartContext.test.jsx src/components/CartDrawer.test.jsx` (in `client/`)
  Expected: PASS.

- [ ] **Step 5: Commit**
  `git add client/src/context client/src/components && git commit -m "feat: add persistent CartContext, global Layout shell, and CartDrawer"`

---

### Task 8: Storefront Catalog Page (`/`) & Product Detail Page (`/products/:slug`)

**Files:**
- Create: `client/src/components/ProductCard.jsx`
- Create: `client/src/pages/CatalogPage.jsx`
- Create: `client/src/pages/ProductDetailPage.jsx`
- Test: `client/src/pages/CatalogPage.test.jsx`, `client/src/pages/ProductDetailPage.test.jsx`

**Interfaces:**
- Consumes: `api.getCategories`, `api.getProducts`, `api.getProduct`, `formatCents` (Task 6), `useCart` (Task 7)
- Produces:
  - `CatalogPage` (route `/`)
  - `ProductDetailPage` (route `/products/:slug`)

- [ ] **Step 1: Write the failing tests in `CatalogPage.test.jsx` and `ProductDetailPage.test.jsx`**
  Tests cover:
  1. `CatalogPage` fetches categories + products, renders responsive cards with stock pills (`In stock`, `Only 3 left`, `Out of stock`), disables `Add to Cart` for out-of-stock products, and refetches when clicking a category pill, changing sort, toggling `In stock only`, or typing a search query.
  2. `ProductDetailPage` loads product by `:slug`, displays breadcrumb, price, stock status, technical `specs` rows, clamps quantity stepper at `stockQty`, adds chosen quantity to cart and opens drawer, and shows a clean 404 state when `api.getProduct` rejects with `404`.

- [ ] **Step 2: Run tests to verify they fail**
  Run: `npm test -- src/pages/CatalogPage.test.jsx src/pages/ProductDetailPage.test.jsx` (in `client/`)
  Expected: FAIL (`Cannot find module`).

- [ ] **Step 3: Implement `ProductCard.jsx`, `CatalogPage.jsx`, and `ProductDetailPage.jsx`**
  - Keep catalog hero crisp and editorial; debounce search input (`250ms`) while letting category/sort/in-stock update immediately.
  - Render loading skeletons during fetches and a retryable error banner if the backend is unavailable.

- [ ] **Step 4: Run tests to verify they pass**
  Run: `npm test -- src/pages/CatalogPage.test.jsx src/pages/ProductDetailPage.test.jsx` (in `client/`)
  Expected: PASS.

- [ ] **Step 5: Commit**
  `git add client/src/components/ProductCard.jsx client/src/pages/CatalogPage* client/src/pages/ProductDetailPage* && git commit -m "feat: build responsive CatalogPage and ProductDetailPage"`

---

### Task 9: Checkout Workflow (`/checkout`) & Order Confirmation Page (`/orders/:orderNumber`)

**Files:**
- Create: `client/src/pages/CheckoutPage.jsx`
- Create: `client/src/pages/OrderConfirmationPage.jsx`
- Test: `client/src/pages/CheckoutPage.test.jsx`

**Interfaces:**
- Consumes: `api.createOrder`, `api.getOrder`, `ApiError`, `formatCents`, `formatDate` (Task 6), `useCart` (Task 7)
- Produces:
  - `CheckoutPage` (route `/checkout`)
  - `OrderConfirmationPage` (route `/orders/:orderNumber`)

- [ ] **Step 1: Write the failing test in `CheckoutPage.test.jsx`**
  Tests cover:
  1. Empty cart renders a friendly empty state with link back to `/`.
  2. Calculates and displays subtotal, shipping (`$12.00` below `$150.00`, `Free` at `>= $150.00`), 8% tax, and total accurately.
  3. **Review Focus #3:** Submitting valid shipping + simulated payment disables the submit button while `api.createOrder` is pending, then clears cart and navigates to `/orders/PK-20261214-ABCD`.
  4. **Review Focus #2:** When `api.createOrder` throws `ApiError(409, 'INSUFFICIENT_STOCK', ..., [{ productId: 1, productName: '...', requested: 4, available: 2 }])`, renders the shortage alert and clicking `"Sync Cart to Available Stock"` updates cart quantities via `syncWithShortages`.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npm test -- src/pages/CheckoutPage.test.jsx` (in `client/`)
  Expected: FAIL (`Cannot find module`).

- [ ] **Step 3: Implement `CheckoutPage.jsx` and `OrderConfirmationPage.jsx`**
  - Simulated payment selector offers `Simulated Card (•••• 4242)` and `Simulated Bank Transfer (Demo)` with an explicit note: `Simulated checkout — no payment details are collected or charged.`
  - `OrderConfirmationPage` accepts `location.state?.order` immediately and falls back to `api.getOrder(orderNumber)` on hard refresh, with a 1-click button to `/admin/orders?highlight=<orderNumber>`.

- [ ] **Step 4: Run test to verify it passes**
  Run: `npm test -- src/pages/CheckoutPage.test.jsx` (in `client/`)
  Expected: PASS.

- [ ] **Step 5: Commit**
  `git add client/src/pages/CheckoutPage* client/src/pages/OrderConfirmationPage.jsx && git commit -m "feat: add CheckoutPage with stock conflict recovery and OrderConfirmationPage"`

---

### Task 10: Order Management Dashboard (`/admin/orders`), App Routing, README & End-to-End Verification

**Files:**
- Create: `client/src/components/StatusBadge.jsx`
- Create: `client/src/components/OrderDetailDrawer.jsx`
- Create: `client/src/pages/OrderManagementPage.jsx`
- Create: `client/src/App.jsx`
- Modify: `client/src/main.jsx`
- Create: `README.md`
- Test: `client/src/pages/OrderManagementPage.test.jsx`

**Interfaces:**
- Consumes: `api.getOrders`, `api.getOrder`, `api.updateOrderStatus`, `formatCents`, `formatDate` (Task 6), `Layout` (Task 7), all page components (Tasks 8–9)
- Produces: Complete runnable app across all 5 routes + portfolio `README.md`.

- [ ] **Step 1: Write the failing test in `OrderManagementPage.test.jsx`**
  Tests cover:
  1. Renders KPI cards (`Total Orders`, `Gross Revenue`, `Pending`, `In Fulfillment`) from `summary` and lists orders.
  2. Clicking a status filter tab or searching refetches via `api.getOrders({ status, search })`.
  3. Opening an order (or landing with `?highlight=PK-20261214-1003`) displays full shipping details and line items, and clicking `"Mark as Paid"` or `"Cancel & Restock"` calls `api.updateOrderStatus`, updates the order status badge, and refreshes summary KPIs.
  4. Terminal orders (`delivered`, `cancelled`) render read-only status info with no transition action buttons.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npm test -- src/pages/OrderManagementPage.test.jsx` (in `client/`)
  Expected: FAIL (`Cannot find module`).

- [ ] **Step 3: Implement `StatusBadge.jsx`, `OrderDetailDrawer.jsx`, `OrderManagementPage.jsx`, `App.jsx`, `main.jsx`, and `README.md`**
  - Mirror `ALLOWED_STATUS_TRANSITIONS` in `OrderDetailDrawer` so only valid next-step actions appear (highlighting `Cancel & Restock` for `pending`, `paid`, `processing`).
  - Write a clean portfolio `README.md` covering project pitch, live features, architecture, MySQL schema, REST API reference, and step-by-step local + cloud MySQL setup.

- [ ] **Step 4: Run full test suite & production build**
  Run:
  - `npm test` in `server/` → Expected: all server tests PASS.
  - `npm test` in `client/` → Expected: all client tests PASS.
  - `npm run build` in `client/` → Expected: Vite production build succeeds with 0 errors.

- [ ] **Step 5: Live end-to-end verification against MySQL**
  - Configure `server/.env` (prompting user for local MySQL credentials if needed), run `npm run db:setup`, start `server` + `client`, verify `/api/health`, browse catalog, place an order, confirm stock decrements in MySQL, advance status and test cancel+restock in `/admin/orders`.

- [ ] **Step 6: Commit**
  `git add client README.md && git commit -m "feat: add OrderManagementPage, full routing, and portfolio README"`
