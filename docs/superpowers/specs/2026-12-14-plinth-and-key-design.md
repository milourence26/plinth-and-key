# Design Document: Plinth & Key — E-Commerce Shopping Platform

**Date:** 2026-12-14  
**Status:** Approved  
**Target Project Path:** `C:\Users\Melloie\.gemini\antigravity\scratch\plinth-and-key`

---

## 1. Intent & Why

The user wants a full-stack e-commerce portfolio project built with **React, Node.js, Express.js, and MySQL** without having a real commercial client yet. The portfolio piece is aimed at **both** audiences:

- **Hiring managers & technical recruiters** evaluating full-stack engineering fundamentals (React state management, clean REST API design, relational MySQL modeling, parameterized SQL, and transactional integrity).
- **Future freelance clients** evaluating visual polish, responsiveness, and whether the developer can ship a trustworthy, real-world online store experience.

Because there is no real client, the project uses an original fictional concept store—**Plinth & Key** (minimalist desk and workspace hardware)—so the app feels like a genuine product rather than a generic lorem-ipsum template, while staying 100% free of copyright or trademark conflicts.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- **Responsive Storefront (React):** Mobile-first product catalog with category filtering, keyword search, sorting, dedicated product detail pages, and a slide-over shopping cart persisted across page reloads.
- **Transactional Checkout (Express + MySQL):** Clean checkout workflow with input validation, simulated payment selection, atomic MySQL transaction handling (`SELECT ... FOR UPDATE`, stock validation, stock decrement, `orders` + `order_items` insertion), and an order confirmation receipt.
- **Order Management (Express + MySQL):** Frictionless 1-click Order Management view (no login wall) where reviewers can search/filter orders, inspect full line-item and shipping details, and advance order statuses (`pending → paid → processing → shipped → delivered` or `cancelled` with automatic stock restock).
- **Real Database Integration:** All catalog items, live stock counts, checkout calculations, and order records are persisted in and served from MySQL via Express REST endpoints.
- **Portfolio-Ready Setup & Documentation:** Works cleanly with the user's existing local MySQL (`C:\Program Files\MySQL`) or a cloud MySQL database via `.env`, with a Node-based setup script (`npm run db:setup`) so it does not require the `mysql` CLI on PATH.

### Non-Goals (Out of Scope for v1)
- Real payment processing (Stripe, PayPal, webhooks). Checkout is clearly labeled as simulated.
- User accounts, authentication, JWT/session management, or role-gated admin login.
- Product/catalog CRUD admin panel (products and categories are seeded via SQL; focus is catalog browsing, cart, checkout, and order management).
- Multi-variant SKU matrices (e.g., separate stock per switch type/color/size); each product is a single SKU with rich structured specs.
- Real carrier shipping calculators, promo/coupon codes, email confirmations, or multi-currency support.

### Anti-Goals (Failure Modes to Avoid)
- **Copyright or brand infringement:** Reusing existing brand names (e.g., KOVA was explicitly ruled out), scraped product photos, or third-party logos.
- **Login friction:** Forcing a busy recruiter or freelance client to sign up or remember admin passwords just to test placing and managing an order.
- **Fake frontend-only state:** Hardcoding product catalogs or orders in React without reading/writing MySQL through Express.
- **Unsafe database practices:** String-concatenated SQL (SQL injection), floating-point money math, or allowing checkout to drive product stock negative.
- **Broken external assets:** Hotlinking external images that may fail or rate-limit; all product images will be original local assets generated for this project.

---

## 3. Constraints

- **Required Tech Stack (User Decision):** React, Node.js, Express.js, MySQL.
- **Environment:** Windows machine with Node.js `v24.22.0`, npm `11.6.2`, and an existing MySQL installation under `C:\Program Files\MySQL` (not currently on the shell PATH; Docker is not installed).
- **IP & Copyright Safety (User Decision):** Original brand name (**Plinth & Key**, verified to have no active commercial store/trademark footprint in desk/tech goods), original copy, original generated product imagery, and a visible **"Portfolio Demo — Simulated Checkout"** notice.
- **Workspace Location (Our Call):** `C:\Users\Melloie\.gemini\antigravity\scratch\plinth-and-key` (user has no active workspace open; we will recommend setting this folder as active once created).

---

## 4. Approaches Considered & Chosen

We evaluated three realistic architectures before selecting Approach 1:

1. **Approach 1 — Clean Full-Stack Split (`client/` Vite + React + Tailwind, `server/` Express + raw `mysql2/promise` SQL)** *(Recommended & Approved)*
   - *Summary:* Single repo with `client/` and `server/`, explicit `schema.sql` + `seed.sql` + Node setup script, parameterized SQL with real checkout transactions, and 1-click Order Management.
   - *Trade-offs:* Slightly more hand-written SQL than an ORM, but directly proves SQL/MySQL proficiency to hiring managers, avoids extra build/codegen complexity, and plugs cleanly into local or cloud MySQL.
2. **Approach 2 — Express + Prisma ORM + Vite/React**
   - *Summary:* Same two-folder structure, replacing raw `mysql2` SQL with Prisma ORM and migrations.
   - *Trade-offs:* Faster CRUD ergonomics, but abstracts away the SQL layer (weaker signal when explicitly showcasing MySQL skills) and adds schema codegen overhead.
3. **Approach 3 — Full Auth & Multi-Role Storefront (Customer Accounts + JWT + Gated Admin)**
   - *Summary:* Adds signup/login, user-bound database carts, and role-protected `/admin` routes.
   - *Trade-offs:* Closer to multi-tenant production stores, but significantly exceeds the stated scope and adds login friction for 60-second portfolio evaluations.

**Decision:** The user approved **Approach 1**.

---

## 5. System Design

*(Note: Items decided directly by the user are marked **[User Decision]**; architectural and product choices made by us on their behalf after they asked us to proceed with the best option are marked **[Our Call]**.)*

### 5.1 Brand, Catalog & Copyright Safety
- **Brand Name:** **Plinth & Key** **[Our Call — verified clear of existing desk/tech brands]**
- **Demo Disclosure:** Subtle persistent top notice bar reading `Portfolio Demo Store · Simulated Checkout · Live Express + MySQL Backend` **[Our Call]**
- **Seeded Catalog:** 5 categories (`Keyboards`, `Desk Lighting`, `Monitor Risers`, `Desk Mats`, `Audio & Accessories`) and 12 original products priced realistically ($34–$249), each with original copy, a short spec list, initial stock between 0–25 (including at least 1 low-stock item with qty 3 and 1 out-of-stock item to showcase stock UI states), and locally stored original generated product images under `client/public/images/products/`. **[Our Call]**
- **Seeded Demo Orders:** 3 pre-populated historical orders in different statuses (`pending`, `processing`, `delivered`) so the Order Management page looks active immediately on first load. **[Our Call]**

### 5.2 Repository Structure **[Our Call]**
```text
plinth-and-key/
├── client/                     # Vite + React (JS) + React Router + Tailwind CSS
│   ├── public/images/products/ # Original generated product imagery
│   └── src/
├── server/                     # Node.js + Express + mysql2/promise + Zod
│   ├── sql/
│   │   ├── schema.sql          # Tables, foreign keys, indexes
│   │   └── seed.sql            # Idempotent categories, products, sample orders
│   ├── scripts/
│   │   └── setup-db.js         # Runs schema + seed via mysql2 (no mysql CLI required)
│   └── src/
├── docs/superpowers/specs/     # Copy of approved design doc
├── package.json                # Root convenience scripts (dev, db:setup, test)
└── README.md                   # Portfolio documentation & setup instructions
```

### 5.3 MySQL Database Schema **[Our Call]**
All monetary fields use `INT UNSIGNED` cents to eliminate floating-point rounding errors. All tables use `InnoDB` and `utf8mb4`.

1. **`categories`**
   - `id` `INT UNSIGNED AUTO_INCREMENT PRIMARY KEY`
   - `slug` `VARCHAR(80) NOT NULL UNIQUE`
   - `name` `VARCHAR(100) NOT NULL`
   - `description` `VARCHAR(255) NOT NULL`
   - `sort_order` `INT UNSIGNED NOT NULL DEFAULT 0`
   - `created_at` `TIMESTAMP DEFAULT CURRENT_TIMESTAMP`

2. **`products`**
   - `id` `INT UNSIGNED AUTO_INCREMENT PRIMARY KEY`
   - `category_id` `INT UNSIGNED NOT NULL` (FK → `categories.id` `ON DELETE RESTRICT`)
   - `sku` `VARCHAR(40) NOT NULL UNIQUE`
   - `slug` `VARCHAR(120) NOT NULL UNIQUE`
   - `name` `VARCHAR(140) NOT NULL`
   - `tagline` `VARCHAR(200) NOT NULL`
   - `description` `TEXT NOT NULL`
   - `specs_json` `JSON NOT NULL` (key/value technical specs)
   - `price_cents` `INT UNSIGNED NOT NULL`
   - `stock_qty` `INT UNSIGNED NOT NULL DEFAULT 0`
   - `image_url` `VARCHAR(255) NOT NULL`
   - `featured` `BOOLEAN NOT NULL DEFAULT FALSE`
   - `created_at` `TIMESTAMP DEFAULT CURRENT_TIMESTAMP`
   - `updated_at` `TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`
   - Indexes on `(category_id)`, `(featured)`, `(price_cents)`.

3. **`orders`**
   - `id` `INT UNSIGNED AUTO_INCREMENT PRIMARY KEY`
   - `order_number` `VARCHAR(32) NOT NULL UNIQUE` (format `PK-YYYYMMDD-XXXX`)
   - `customer_name` `VARCHAR(120) NOT NULL`
   - `customer_email` `VARCHAR(160) NOT NULL`
   - `shipping_address` `VARCHAR(255) NOT NULL`
   - `shipping_city` `VARCHAR(100) NOT NULL`
   - `shipping_postal_code` `VARCHAR(30) NOT NULL`
   - `shipping_country` `VARCHAR(80) NOT NULL`
   - `payment_method` `VARCHAR(60) NOT NULL` (e.g., `Simulated Card (•••• 4242)`)
   - `subtotal_cents` `INT UNSIGNED NOT NULL`
   - `shipping_cents` `INT UNSIGNED NOT NULL`
   - `tax_cents` `INT UNSIGNED NOT NULL`
   - `total_cents` `INT UNSIGNED NOT NULL`
   - `status` `ENUM('pending','paid','processing','shipped','delivered','cancelled') NOT NULL DEFAULT 'pending'`
   - `notes` `VARCHAR(500) NULL`
   - `created_at` `TIMESTAMP DEFAULT CURRENT_TIMESTAMP`
   - `updated_at` `TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`
   - Indexes on `(status)`, `(created_at DESC)`.

4. **`order_items`**
   - `id` `INT UNSIGNED AUTO_INCREMENT PRIMARY KEY`
   - `order_id` `INT UNSIGNED NOT NULL` (FK → `orders.id` `ON DELETE CASCADE`)
   - `product_id` `INT UNSIGNED NOT NULL` (FK → `products.id` `ON DELETE RESTRICT`)
   - `product_name_snapshot` `VARCHAR(140) NOT NULL`
   - `product_sku_snapshot` `VARCHAR(40) NOT NULL`
   - `unit_price_cents_snapshot` `INT UNSIGNED NOT NULL`
   - `quantity` `INT UNSIGNED NOT NULL`
   - `line_total_cents` `INT UNSIGNED NOT NULL`
   - Index on `(order_id)`.

### 5.4 REST API Contract **[Our Call]**
Base prefix: `/api`. All error responses follow a uniform JSON envelope:
```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Human-readable summary", "details": [] } }
```

| Method & Endpoint | Purpose | Key Behavior |
|---|---|---|
| `GET /api/health` | Health & DB check | Runs `SELECT 1` against MySQL; returns `200 { status: "ok", database: "connected" }` or `503`. |
| `GET /api/categories` | List categories | Ordered by `sort_order`; includes `productCount` per category via `LEFT JOIN`. |
| `GET /api/products` | Browse & filter catalog | Query params: `category` (slug), `search` (matches name/tagline/description), `sort` (`featured`, `price_asc`, `price_desc`, `newest`), `inStock` (`true`). |
| `GET /api/products/:slug` | Product detail | Returns full product record with category name/slug and parsed `specs`. `404` if missing. |
| `POST /api/orders` | Checkout & create order | Validates customer fields + non-empty `items: [{ productId, quantity }]` (qty 1–20 per line). Inside a MySQL transaction: locks target product rows (`SELECT ... FOR UPDATE`), verifies existence (`404`) and stock (`409 INSUFFICIENT_STOCK` with item-level shortages), computes pricing server-side (free shipping ≥ `$150.00` else `$12.00`; `8%` rounded demo tax), decrements `stock_qty`, inserts `orders` (initial status `'pending'`) + `order_items`, commits, returns `201` with full order + items. |
| `GET /api/orders` | List orders (Order Management) | Query params: `status`, `search` (matches `order_number`, `customer_name`, `customer_email`). Returns `{ orders, summary }` where `summary` includes counts by status and non-cancelled gross revenue in cents. |
| `GET /api/orders/:orderNumber` | Order detail | Returns full order with `items` array. `404` if missing. |
| `PATCH /api/orders/:orderNumber/status` | Update order status | Validates target status. Rejects updates to terminal states (`delivered`, `cancelled`) with `409 INVALID_STATUS_TRANSITION`. If transitioning to `cancelled` from `pending`, `paid`, or `processing`, runs in a transaction to restore `order_items.quantity` back to `products.stock_qty`. Returns updated order + items. |

### 5.5 Frontend Screens & User Flows **[Our Call]**
1. **Global Shell:** Demo notice strip + sticky header (`PLINTH & KEY` logo, `Shop` and `Order Management` nav links, Cart button with live item count badge) + slide-over Cart Drawer accessible on every page.
2. **Storefront Catalog (`/`):**
   - Editorial hero section showcasing the workspace aesthetic and a primary CTA to jump into the catalog.
   - Filter bar: category pills (`All` + 5 categories), debounced search input, sort selector (`Featured`, `Price: Low to High`, `Price: High to Low`, `Newest`), and an `In stock only` toggle.
   - Responsive product grid (1 col mobile, 2 col tablet, 3–4 col desktop) with image, category tag, name, tagline, price, stock status pill (`In stock`, `Only X left`, `Out of stock`), and quick `Add to Cart` button (disabled when out of stock or cart already holds max stock).
3. **Product Detail (`/products/:slug`):**
   - Breadcrumb (`Shop / Category / Product`), high-res product image, title, SKU, price, live stock badge, quantity stepper capped at `stock_qty`, `Add to Cart` CTA, full description, and clean key-value specifications table.
4. **Slide-Over Cart Drawer:**
   - Persisted in `localStorage` (stores product IDs/metadata and quantities, re-validated against server stock on checkout).
   - Free-shipping progress bar (`$150` threshold), per-item `+` / `-` / remove controls, live subtotal, and `Proceed to Checkout` button.
5. **Checkout (`/checkout`):**
   - Two-column layout: shipping & contact form + simulated payment method radio group (e.g., `Demo Credit Card`, `Demo Bank Transfer` — explicitly marked simulated, no card numbers stored), plus optional order notes.
   - Right-hand live summary showing items, subtotal, shipping (`Free` or `$12.00`), estimated 8% tax, and total.
   - Submitting calls `POST /api/orders`. On `409 INSUFFICIENT_STOCK`, highlights the affected item(s) and offers a 1-click button to sync cart quantities to current stock. On `201`, clears the cart and navigates to `/orders/:orderNumber`.
6. **Order Confirmation (`/orders/:orderNumber`):**
   - Confirmation header with order number, status pill, timestamp, shipping details, itemized receipt, and buttons for `Manage This Order` (`/admin/orders?highlight=<orderNumber>`) and `Back to Store`.
7. **Order Management (`/admin/orders`):**
   - Summary KPI row (`Total Orders`, `Gross Revenue`, `Pending`, `In Fulfillment`).
   - Status filter tabs (`All`, `Pending`, `Paid`, `Processing`, `Shipped`, `Delivered`, `Cancelled`) + search bar.
   - Responsive table (cards on mobile) listing order number, customer, date, item count, total, status badge, and quick inspect action.
   - Side drawer or expandable detail view showing full shipping info, line items, and a status transition control (including `Cancel & Restock` when eligible) that calls `PATCH /api/orders/:orderNumber/status` and immediately updates UI state.

### 5.6 Visual Direction **[Our Call]**
- Warm architectural minimalism suited to workspace hardware: warm alabaster background (`#F7F5F0`), crisp elevated surfaces (`#FFFFFF`), deep charcoal ink (`#1C1B18`), muted stone secondary text (`#6B665C`), and terracotta-walnut primary accent (`#A85A34`).
- Editorial display + clean sans + tabular monospace for prices, SKUs, and order numbers.

### 5.7 Database Configuration & Local/Cloud Portability **[Our Call]**
- `server/.env.example` documents both individual connection vars (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL`) and optional `DATABASE_URL`.
- `npm run db:setup` reads `server/.env`, connects via `mysql2/promise`, creates the database if missing (when permitted), runs `schema.sql`, and runs idempotent `seed.sql`.
- Zero dependency on `mysql.exe` being on the user's Windows PATH.

---

## 6. What's Left to the Builder

The following implementation details are intentionally left to the planning and build phase:
- Exact React component hierarchy, state context vs. reducer structure for cart, and Tailwind v4/v3 setup.
- Vite dev proxy setup (`/api` → Express port `4000`) and CORS configuration for production builds.
- Exact product catalog copy, SKUs, and technical specs for the 12 Plinth & Key products, plus generating and saving the 12 local product images.
- Exact status transition validation table (e.g., whether `shipped` can jump directly to `delivered` or skip `processing`, while preventing backward transitions out of terminal states).
- Automated backend test suite (API endpoint tests + transactional stock/restock tests) and frontend build/verification checklist.
- Portfolio `README.md` structure (screenshots, architecture overview, API reference, local + deployment instructions).
