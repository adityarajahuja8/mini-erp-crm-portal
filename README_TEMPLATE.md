# Mini ERP + CRM Operations Portal

A wholesale/distribution operations portal covering **Customer CRM**, **Product & Inventory management**, and **Sales Challans** with role-based access control.

---

## Live Links

| | URL |
|---|---|
| Frontend | `[url]` |
| Backend API | `[url]` |
| GitHub Repo | `[url]` |

---

## Architecture Overview

REST API built in **Express.js + TypeScript** exposes `/auth`, `/customers`, `/products`, and `/challans` endpoints, secured with **JWT** middleware and role guards. A **React + Vite** SPA consumes the API using Axios with an auth interceptor that attaches the bearer token. Role-based routing restricts page access on the frontend, mirroring the same role guards on the backend. Confirming a challan runs inside a **single Prisma `$transaction`** that validates stock, writes `stock_movements`, decrements `products.current_stock`, and atomically updates the challan status — the entire operation rolls back with HTTP 409 if any product has insufficient stock.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Node.js, TypeScript, Express.js |
| ORM | Prisma |
| Database | PostgreSQL (Neon / Supabase) |
| Validation | Zod |
| Auth | JWT (`jsonwebtoken`) + bcrypt |
| Frontend | React, TypeScript, Vite |
| Styling | TailwindCSS |
| HTTP Client | Axios |
| Deployment | Render (backend) + Neon (DB) + Vercel (frontend) |

---

## Roles & Access

| Role | Permissions |
|---|---|
| **Admin** | Full access to all modules; user management; soft-delete |
| **Sales** | Create/edit customers and challan drafts; confirm/cancel challans |
| **Warehouse** | Manage products; record manual stock movements; view challans |
| **Accounts** | Read-only access to customers, products, and challans |

---

## Local Setup

### Prerequisites
- Node.js 18+
- PostgreSQL 14+ (or a free Neon/Supabase connection string)

### Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env — set DATABASE_URL, JWT_SECRET, PORT
npx prisma migrate dev --name init
npm run seed        # creates one user per role + sample data
npm run dev         # starts on http://localhost:3001
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env
# Edit .env — set VITE_API_URL=http://localhost:3001
npm run dev         # starts on http://localhost:5173
```

---

## Environment Variables

### Backend (`.env`)
| Variable | Description | Example |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://user:pass@host/db` |
| `JWT_SECRET` | Secret used to sign JWT tokens | any long random string |
| `PORT` | Port the API listens on | `3001` |
| `NODE_ENV` | Environment | `development` / `production` |

### Frontend (`.env`)
| Variable | Description | Example |
|---|---|---|
| `VITE_API_URL` | Base URL of the backend API | `https://api.yourdomain.com` |

> ⚠️ Never commit `.env`. Only `.env.example` (with placeholder values) is committed to git.

---

## Deployment

### Database
1. Create a free PostgreSQL database on [Neon](https://neon.tech) or [Supabase](https://supabase.com)
2. Copy the connection string

### Backend (Render)
1. Connect your GitHub repo to [Render](https://render.com)
2. Create a **Web Service**, set root to `backend/`
3. Build command: `npm install && npx prisma migrate deploy`
4. Start command: `npm start`
5. Add env vars: `DATABASE_URL`, `JWT_SECRET`, `PORT`, `NODE_ENV=production`

### Frontend (Vercel)
1. Connect your GitHub repo to [Vercel](https://vercel.com)
2. Set root to `frontend/`
3. Add env var: `VITE_API_URL` = your Render backend URL
4. Ensure backend CORS allows the Vercel origin

---

## Test Credentials

| Role | Email | Password |
|---|---|---|
| Admin | `admin@erp.dev` | `[fill after seed]` |
| Sales | `sales@erp.dev` | `[fill after seed]` |
| Warehouse | `warehouse@erp.dev` | `[fill after seed]` |
| Accounts | `accounts@erp.dev` | `[fill after seed]` |

---

## API Documentation

Postman collection: `[link or /postman/collection.json in repo]`

All routes are documented with example request bodies and expected responses. Run the collection against `{{base_url}}` = your local or deployed API URL.

Key routes:
```
POST   /auth/login
GET    /customers?search=&status=&page=&limit=
POST   /customers
GET    /customers/:id
POST   /customers/:id/followups
GET    /products?low_stock=true&page=&limit=
POST   /products/:id/stock-movement
GET    /challans
POST   /challans
POST   /challans/:id/confirm    ← core business logic
POST   /challans/:id/cancel
```

---

## Business Logic Notes

- **Challan confirm is atomic:** A single DB transaction checks stock, decrements `products.current_stock`, writes `stock_movements` (type OUT), and sets `challans.status = confirmed`. If any product has insufficient stock, the entire transaction rolls back and the API returns **HTTP 409** with a list of failing products.
- **Stock cannot go negative:** Enforced at the API level (pre-check before transaction) *and* at the DB level via a `CHECK (current_stock >= 0)` constraint.
- **Challan cancel restores stock:** Cancelling a confirmed challan writes `IN` stock_movements and restores product quantities.
- **Product snapshots:** `product_name_snapshot`, `product_sku_snapshot`, and `unit_price_snapshot` are stored on `challan_items` at creation time so historical challans are unaffected by product changes.

---

## Assumptions

- GST number is optional and stored as-is with no GSTIN format validation.
- JWT tokens are stored in `localStorage` (acceptable for this internal tool; would use `httpOnly` cookies in production).
- Challan number sequence is per-year and zero-padded to 4 digits: `CH-2026-0001`.
- Soft-delete (rather than hard-delete) is used for customers and products to preserve referential integrity.
- `accounts` role has read-only access everywhere; no write permissions.

---

## Known Limitations / Incomplete Parts

- No invoice/PDF generation — challans only (bonus feature, not implemented).
- No product image upload to S3 (bonus feature, schema field reserved as `image_url`).
- No email notifications for follow-up dates.
- Password reset flow not implemented (admin creates/resets users directly).
- No unit or integration test suite (would add Jest + Supertest given more time).

---

## Running the Screen Recording

If the live deployment is unavailable, a full flow screen recording is included at `docs/screen-recording.mp4` showing:
1. Login as each role
2. Customer CRM: add, search, follow-up
3. Product: add, adjust stock
4. Challan: create draft, confirm (including insufficient stock error), cancel

