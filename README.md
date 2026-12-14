# Plinth & Key — Full-Stack E-Commerce Platform

A portfolio-ready full-stack e-commerce storefront and order management platform built with **React**, **Node.js**, **Express.js**, and **MySQL**.

**Plinth & Key** is an original, copyright-safe concept brand selling minimalist architectural desk and workspace hardware—complete with original studio product imagery, transactional checkout, live inventory enforcement, and a frictionless Order Management dashboard.

---

## Key Features

### Frontend (React + Vite + Tailwind CSS)
- **Responsive Product Catalog (`/`)**: Category filtering, debounced keyword search, price/featured sorting, in-stock toggle, and clear stock status indicators (`In stock`, `Only X left`, `Out of stock`).
- **Product Detail View (`/products/:slug`)**: Full specs table, live stock-capped quantity selector, and direct cart drawer integration.
- **Persistent Slide-Over Cart**: Persisted in `localStorage` with corrupt-storage recovery, live subtotal, and a dynamic `$150.00` free-shipping progress bar.
- **Simulated Checkout (`/checkout`)**: Input validation, simulated payment options (no real card numbers collected), server-authoritative pricing, double-submit protection, and 1-click stock-conflict recovery (`409 INSUFFICIENT_STOCK`).
- **Order Confirmation (`/orders/:orderNumber`) & Order Management (`/admin/orders`)**: Instant order receipt plus a zero-login-wall operations dashboard to search/filter orders, inspect line items, advance fulfillment statuses, and cancel pre-shipped orders with automatic MySQL restocking.

### Backend (Node.js + Express + MySQL)
- **Raw Parameterized SQL (`mysql2/promise`)**: Zero ORM abstraction—clean InnoDB relational schema (`categories`, `products`, `orders`, `order_items`), foreign keys, indexes, and integer-cent monetary columns.
- **Transactional Checkout**: `SELECT ... FOR UPDATE` row locking prevents overselling and negative stock under concurrent requests, merges duplicate product line items safely, writes historical price/SKU snapshots, and rolls back atomically on conflict.
- **Status State Machine & Automatic Restock**: Enforces valid order status transitions (`pending → paid → processing → shipped → delivered` or `cancelled`), rejects edits on terminal orders (`409`), and atomically restores `products.stock_qty` when cancelling before shipment.
- **Uniform API Error Envelope**: Every non-2xx response returns `{ error: { code, message, details } }` with Zod request validation.

---

## Architecture

```text
plinth-and-key/
├── client/                     # React 19 + Vite + React Router + Tailwind CSS
│   ├── public/images/products/ # 12 original studio product images
│   └── src/
│       ├── components/         # Layout, CartDrawer, ProductCard, StatusBadge, OrderDetailDrawer
│       ├── context/            # CartContext (persistent reducer + stock syncing)
│       ├── lib/                # REST API client, ApiError, currency/date formatters
│       └── pages/              # Catalog, ProductDetail, Checkout, OrderConfirmation, OrderManagement
├── server/                     # Node.js + Express 5 + mysql2/promise + Zod
│   ├── sql/
│   │   ├── schema.sql          # Relational MySQL schema (InnoDB, utf8mb4)
│   │   └── seed.sql            # Idempotent 5 categories, 12 products, 3 sample orders
│   ├── scripts/setup-db.js     # One-command MySQL bootstrap via mysql2 (no mysql CLI needed)
│   └── src/
│       ├── config/             # Local DB_* & cloud DATABASE_URL config parser
│       ├── db/                 # Connection pool factory
│       ├── lib/                # Integer-cents pricing & order number generator
│       ├── middleware/         # AppError & uniform JSON error handler
│       ├── routes/             # /api/health, /api/categories, /api/products, /api/orders
│       ├── services/           # SQL queries, DTO mappers, checkout & status transactions
│       └── validation/         # Zod request schemas
└── docs/superpowers/           # Design specification & implementation plan
```

---

## REST API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Verifies API & MySQL connectivity (`200` / `503`) |
| `GET` | `/api/categories` | Lists categories ordered by `sort_order` with product counts |
| `GET` | `/api/products` | Filters catalog by `category`, `search`, `sort` (`featured`, `price_asc`, `price_desc`, `newest`), `inStock` |
| `GET` | `/api/products/:slug` | Returns single product detail with parsed `specs` |
| `POST` | `/api/orders` | Validates payload, checks/decrements stock in a transaction, creates `orders` + `order_items` (`201` / `409`) |
| `GET` | `/api/orders` | Lists orders with `status` & `search` filters plus KPI `summary` |
| `GET` | `/api/orders/:orderNumber` | Returns full order record and snapshot line items |
| `PATCH` | `/api/orders/:orderNumber/status` | Advances status or cancels & restocks pre-shipped orders (`200` / `409`) |

---

## Quick Start

### 1. Install Dependencies
```bash
npm --prefix server install
npm --prefix client install
```

### 2. Configure MySQL (`server/.env`)
Copy `server/.env.example` to `server/.env` and enter your local MySQL credentials (MySQL Server, XAMPP, or Laragon) **or** a cloud `DATABASE_URL` (e.g., Aiven, TiDB Cloud, Railway):

```env
PORT=4000
CORS_ORIGIN=http://localhost:5173
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=plinth_and_key
DB_SSL=false
```

### 3. Initialize & Seed the Database
Works without needing the `mysql` CLI on your PATH:
```bash
npm run db:setup
```

### 4. Run Backend & Frontend
In two terminals:
```bash
npm run dev:server   # Express API on http://localhost:4000
npm run dev:client   # React app on http://localhost:5173 (proxies /api -> :4000)
```

### 5. Run Tests & Production Build
```bash
npm run test:server
npm run test:client
npm run build
```

---

## Deploying Online (Vercel + Cloud MySQL)

This repository is pre-configured to deploy **both** the React storefront and the Express `/api/*` backend inside a single Vercel project via [vercel.json](./vercel.json) and [api/index.js](./api/index.js):

1. **Provision a free Cloud MySQL database** on [Aiven](https://aiven.io) or [TiDB Cloud](https://tidbcloud.com) and copy its connection string (`DATABASE_URL`).
2. **Seed the cloud database once** by setting `DATABASE_URL` and `DB_SSL=true` in `server/.env` and running:
   ```bash
   npm run db:setup
   ```
3. **Push to GitHub** and import the repository into **Vercel** with environment variables:
   - `DATABASE_URL` = your cloud MySQL connection string
   - `DB_SSL` = `true`
   - `CORS_ORIGIN` = your deployed Vercel URL (optional when same-origin)

