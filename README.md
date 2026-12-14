# Plinth & Key — Full-Stack E-Commerce Platform

A portfolio-ready full-stack e-commerce storefront and order management platform built with **React**, **Node.js**, **Express.js**, and **PostgreSQL**.

**Plinth & Key** is an original, copyright-safe concept brand selling minimalist architectural desk and workspace hardware—complete with 12 original studio product photos, split-screen demo authentication, transactional checkout, live inventory enforcement, and a frictionless Order Management dashboard.

---

## Key Features

### Frontend (React + Vite + Tailwind CSS)
- **Responsive Product Catalog (`/`)**: Category filtering, debounced keyword search, price/featured sorting, in-stock toggle, and clear stock status indicators (`In stock`, `Only X left`, `Out of stock`).
- **Product Detail View (`/products/:slug`)**: Full specs table, live stock-capped quantity selector, and direct cart drawer integration.
- **Persistent Slide-Over Cart**: Persisted in `localStorage` with corrupt-storage recovery, live subtotal, and a dynamic `$150.00` free-shipping progress bar.
- **Demo Sign In / Create Account (`/login`)**: Optional modern split-screen auth with 1-click Demo Member, smooth sign-in/sign-out toasts, header avatar pill, and checkout prefill.
- **Simulated Checkout (`/checkout`)**: Input validation, simulated payment options, server-authoritative pricing, double-submit protection, and 1-click stock-conflict recovery (`409 INSUFFICIENT_STOCK` / `404`).
- **Order Confirmation (`/orders/:orderNumber`) & Order Management (`/admin/orders`)**: Instant order receipt plus a responsive operations dashboard to search/filter orders, inspect line items, advance fulfillment statuses, and cancel pre-shipped orders with automatic PostgreSQL restocking.

### Backend (Node.js + Express + PostgreSQL)
- **Raw Parameterized SQL (`pg`)**: Clean relational schema (`categories`, `products`, `orders`, `order_items`), foreign keys, `JSONB` specs, `CHECK` constraints, indexes, and integer-cent monetary columns.
- **Transactional Checkout**: `SELECT ... FOR UPDATE` row locking (`WHERE id = ANY($1::int[])`) prevents overselling and negative stock under concurrent requests, merges duplicate product line items safely, writes historical price/SKU snapshots, and rolls back atomically on conflict.
- **Status State Machine & Automatic Restock**: Enforces valid order status transitions (`pending → paid → processing → shipped → delivered` or `cancelled`), rejects edits on terminal orders (`409`), and atomically restores `products.stock_qty` when cancelling before shipment.
- **Uniform API Error Envelope**: Every non-2xx response returns `{ error: { code, message, details } }` with Zod request validation.

---

## REST API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Verifies API & PostgreSQL connectivity (`200` / `503`) |
| `GET` | `/api/categories` | Lists categories ordered by `sort_order` with product counts |
| `GET` | `/api/products` | Filters catalog by `category`, `search` (`ILIKE`), `sort`, `inStock` |
| `GET` | `/api/products/:slug` | Returns single product detail with parsed `JSONB` specs |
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

### 2. Configure PostgreSQL (`server/.env`)
Copy `server/.env.example` to `server/.env` and set your **Neon**, **Supabase**, or local PostgreSQL connection string:

```env
PORT=4000
CORS_ORIGIN=http://localhost:5173
DATABASE_URL=postgresql://user:password@ep-example.us-east-2.aws.neon.tech/neondb?sslmode=require
```

### 3. Initialize & Seed the Database
```bash
npm run db:setup
```

### 4. Run Locally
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

## Deploying Online (Vercel + Neon / Supabase)

This repository deploys **both** the React storefront and Express `/api/*` backend inside one Vercel project via [vercel.json](./vercel.json) and [api/index.js](./api/index.js):

1. **Create a free PostgreSQL database** on [Neon](https://neon.tech) or [Supabase](https://supabase.com) (or attach **Neon** directly via Vercel Storage Marketplace — `DATABASE_URL` / `POSTGRES_URL` is auto-detected).
2. **Seed the database once** using your cloud `DATABASE_URL`:
   ```bash
   npm run db:setup
   ```
3. **Push to GitHub** and deploy on **Vercel** with `DATABASE_URL` configured in Project Environment Variables.
