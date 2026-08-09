# Mini ERP + CRM — Project Plan
> Case study: Full Stack Developer – Wholesale/Distribution Operations Portal

---

## 0. Repo & Folder Structure

```
mini-erp-crm-portal/
├── backend/
│   ├── src/
│   │   ├── config/          # db, env, cors config
│   │   ├── middleware/       # auth (JWT), role guard, error handler
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── customers/
│   │   │   ├── products/
│   │   │   ├── challans/
│   │   │   └── users/       # admin user management
│   │   ├── utils/           # challan number generator, pagination helper
│   │   └── index.ts         # app entry, express setup, global error handler
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.ts          # one user per role + sample data
│   ├── .env.example
│   ├── tsconfig.json
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/             # axios instance + per-module API calls
│   │   ├── components/      # shared UI: Table, Modal, Badge, Sidebar
│   │   ├── context/         # AuthContext (JWT, user, role)
│   │   ├── hooks/           # useAuth, usePagination
│   │   ├── pages/
│   │   │   ├── auth/        # Login
│   │   │   ├── customers/   # List, Detail, AddEdit
│   │   │   ├── products/    # List, AddEdit, StockMovements
│   │   │   └── challans/    # List, Create, Detail
│   │   ├── routes/          # ProtectedRoute, RoleRoute
│   │   ├── types/           # shared TS interfaces
│   │   └── main.tsx
│   ├── .env.example
│   └── package.json
├── PROJECT_PLAN.md
└── README.md
```

---

## 1. Database Schema (PostgreSQL via Prisma)

### `users`
| Column | Type | Notes |
|---|---|---|
| id | UUID PK | `gen_random_uuid()` |
| name | varchar | |
| email | varchar, unique | |
| password_hash | varchar | bcrypt, min 10 rounds |
| role | enum(`admin`,`sales`,`warehouse`,`accounts`) | |
| is_active | boolean | default true |
| created_at | timestamp | default now() |
| updated_at | timestamp | auto-updated |

### `customers`
| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| name | varchar(255), not null | |
| mobile | varchar(20), not null | |
| email | varchar, nullable | |
| business_name | varchar, nullable | |
| gst_number | varchar(15), nullable | not validated against GSTIN format |
| customer_type | enum(`retail`,`wholesale`,`distributor`) | |
| address | text | |
| status | enum(`lead`,`active`,`inactive`) | default `lead` |
| follow_up_date | date, nullable | |
| notes | text, nullable | latest note; full history in `customer_followups` |
| created_by | FK -> users.id | |
| created_at / updated_at | timestamps | |
| deleted_at | timestamp, nullable | soft-delete |

### `customer_followups`
| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| customer_id | FK -> customers.id | |
| note | text, not null | |
| follow_up_date | date, nullable | |
| created_by | FK -> users.id | |
| created_at | timestamp | |

### `products`
| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| name | varchar(255), not null | |
| sku | varchar(100), unique, not null | |
| category | varchar(100) | |
| unit_price | numeric(10,2), not null | |
| current_stock | integer, not null, default 0 | CHECK (current_stock >= 0) |
| min_stock_alert | integer, not null, default 0 | |
| location | varchar(255) | warehouse / bin / shelf |
| image_url | varchar, nullable | bonus: S3 key or public URL |
| created_by | FK -> users.id | |
| created_at / updated_at | timestamps | |
| deleted_at | timestamp, nullable | soft-delete |

> **DB constraint:** `CHECK (current_stock >= 0)` — belt-and-suspenders guard alongside the API-level check.

### `stock_movements`
| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| product_id | FK -> products.id | |
| quantity_changed | integer, not null | positive number; direction from movement_type |
| movement_type | enum(`in`,`out`) | |
| reason | varchar(255) | e.g. purchase, challan, manual_adjustment, return |
| reference_id | varchar, nullable | e.g. challan_number for traceability |
| created_by | FK -> users.id | |
| created_at | timestamp | |

### `challans`
| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| challan_number | varchar, unique | auto-generated: CH-YYYY-NNNN |
| customer_id | FK -> customers.id | |
| customer_name_snapshot | varchar | denormalized at creation time |
| status | enum(`draft`,`confirmed`,`cancelled`) | default `draft` |
| total_quantity | integer | stored (sum of items.quantity) |
| total_amount | numeric(12,2) | stored (sum of unit_price_snapshot x quantity) |
| notes | text, nullable | |
| created_by | FK -> users.id | |
| created_at | timestamp | |
| confirmed_at | timestamp, nullable | |
| cancelled_at | timestamp, nullable | |

### `challan_items`
| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| challan_id | FK -> challans.id, ON DELETE CASCADE | |
| product_id | FK -> products.id | retain FK for traceability |
| product_name_snapshot | varchar | snapshot at challan creation |
| product_sku_snapshot | varchar | |
| unit_price_snapshot | numeric(10,2) | |
| quantity | integer, not null | must be > 0 |

**Key relations:** customers 1—N followups; products 1—N stock_movements; challans 1—N challan_items; confirming a challan runs a single DB transaction that: (1) checks each item's current_stock >= quantity, (2) writes one `stock_movements` row (type OUT) per item, (3) decrements `products.current_stock`, (4) sets `challans.status = confirmed`. If any stock check fails, the whole transaction rolls back and returns HTTP 409.

---

## 2. API Route Plan

### Auth
- `POST /auth/login` → { email, password } → { token, user: { id, name, role } }
- `GET /auth/me` → current user from JWT
- `POST /auth/register` (admin-only, or seed script instead)

### Users (admin only)
- `GET /users` → list all users
- `POST /users` → create user
- `PUT /users/:id` → update / toggle is_active

### Customers (admin, sales manage; accounts, warehouse read)
- `GET /customers?search=&status=&type=&page=&limit=&follow_up_before=`
- `POST /customers`
- `GET /customers/:id`
- `PUT /customers/:id`
- `DELETE /customers/:id` → soft-delete (admin only)
- `POST /customers/:id/followups`
- `GET /customers/:id/followups`

### Products (admin, warehouse manage; sales/accounts read)
- `GET /products?search=&category=&low_stock=true&page=&limit=`
- `POST /products` (admin/warehouse)
- `GET /products/:id`
- `PUT /products/:id`
- `DELETE /products/:id` → soft-delete (admin only)
- `GET /products/low-stock` → items where current_stock <= min_stock_alert
- `POST /products/:id/stock-movement` → manual IN/OUT (warehouse)
- `GET /products/:id/stock-movements`

### Sales Challans (sales creates/edits drafts; all roles view)
- `GET /challans?status=&customer_id=&page=&limit=&from=&to=`
- `POST /challans` → creates as Draft with items
- `GET /challans/:id`
- `PUT /challans/:id` → edit while Draft only; replaces items atomically
- `POST /challans/:id/confirm` → validates stock, decrements, writes movements; atomic transaction; HTTP 409 on any stock shortfall
- `POST /challans/:id/cancel` → restores stock if was confirmed

### Standard conventions
- 200/201 success · 400 validation error · 401 unauthenticated · 403 wrong role · 404 not found · 409 conflict (insufficient stock)
- Every list returns `{ data, total, page, limit, totalPages }`
- Validate with `zod` (Express) — validated before any DB call
- Error shape: `{ success: false, message: string, errors?: Record<string, string> }`
- Success shape: `{ success: true, data: T }`
- Role guard: `requireAuth` + `requireRole(...roles)` middleware chained on each route

---

## 3. Frontend Pages & Role Visibility

| Page | Path | Roles |
|---|---|---|
| Login | `/login` | public |
| Dashboard | `/` | all |
| Customer List | `/customers` | admin, sales, accounts |
| Customer Add/Edit | `/customers/new`, `/customers/:id/edit` | admin, sales |
| Customer Detail | `/customers/:id` | admin, sales, accounts |
| Product List | `/products` | all |
| Product Add/Edit | `/products/new`, `/products/:id/edit` | admin, warehouse |
| Stock Movement Log | `/products/:id/movements` | admin, warehouse |
| Challan List | `/challans` | all |
| Challan Create | `/challans/new` | sales, admin |
| Challan Detail | `/challans/:id` | all |
| User Management | `/users` | admin only |

---

## 4. Key Business Logic (must not be cut)

1. **Challan confirm is atomic** — single Prisma `$transaction` wraps all stock decrements, movement writes, and status update. Partial failure rolls back everything → HTTP 409 with list of failing products and shortfalls.
2. **Stock cannot go negative** — enforced at API level before transaction AND at DB level via `CHECK (current_stock >= 0)`.
3. **Snapshot on challan creation** — `product_name_snapshot`, `product_sku_snapshot`, `unit_price_snapshot` copied from product at time of challan creation so historical challans are unaffected by later price/name changes.
4. **Challan number auto-generation** — sequential per year: `CH-2026-0001`, `CH-2026-0002`, … generated inside a transaction to avoid collisions.
5. **Cancel restores stock** — if a *confirmed* challan is cancelled, each item's quantity is added back to `products.current_stock` and an `IN` stock_movement is written with `reason = 'challan_cancel'`.

---

## 5. Bonus Features (prioritized by value)

| Priority | Feature | Notes |
|---|---|---|
| Required | Postman collection | Must submit regardless |
| Required | Screen recording | Required if not deploying |
| High | PDF export (challan) | `@react-pdf/renderer` or server-side `pdfkit` |
| High | Docker setup | `docker-compose.yml` for backend + db |
| Medium | Product image upload to S3 | `multer` + `@aws-sdk/client-s3`; store key in `products.image_url` |
| Medium | GitHub Actions CI | lint + build check on push to main |
| Low | Dashboard stats | counts of active customers, low-stock alerts, draft/confirmed challans |
| Low | AWS EC2/ECS deploy | Bonus per PDF; document in README |

---

## 6. 48-Hour Prioritized Build Order

Build vertically (DB → API → UI one module at a time) so there is always something demoable. Never finish all backend before touching the frontend.

| Hours | Task | Why this order |
|---|---|---|
| 0–1 | `git init`, repo structure, `npm init` both packages, `tsconfig.json`, `.env.example`, first empty commit + push | Foundation; catch tooling issues early |
| 1–3 | Prisma schema (all tables), `prisma migrate dev`, `seed.ts` (one user per role + sample data) | Everything downstream needs real data |
| 3–5 | Express app shell: `index.ts`, global error handler, CORS, helmet, zod validation middleware, health `GET /` | Middleware bugs surface early |
| 5–7 | Auth module: `POST /auth/login`, `GET /auth/me`, JWT util, `requireAuth`, `requireRole` | Every other module needs this |
| 7–8 | **Deploy skeleton** to Render (backend) + Neon (DB) + Vercel (frontend shell) | Deploy early; catches env/config issues while stakes are low |
| 8–14 | Customer CRM: all 7 endpoints + React pages (list with search/filter, add/edit form, detail + follow-ups) | Simplest module; validates the full-stack pattern |
| 14–20 | Product/Inventory: all 8 endpoints + React pages (list with low-stock badge, add/edit form, stock movement log) | Prerequisite for challans |
| 20–30 | Sales Challan: all 6 endpoints (especially atomic confirm logic) + React flow (customer picker → product multi-add → draft → confirm) | Largest business logic block; give it the most time |
| 30–33 | User management page (admin), Dashboard stats cards | Polish admin experience |
| 33–37 | Frontend polish: responsive sidebar, role-based nav, loading skeletons, error toasts, empty states | Do *after* all core flows work |
| 37–40 | Full redeploy + smoke-test every role's flow on live URLs | Integration bugs surface here |
| 40–42 | Postman collection, README final fill-in | Submission artifact |
| 42–44 | Buffer for bugs found during smoke test | Always keep buffer |
| 44–46 | Screen recording: login as each role → CRM → inventory → challan draft→confirm | Reflects finished state |
| 46–48 | Final commit, tag `v1.0.0`, update README with live links + test creds, submit | |

> **If time gets tight, cut in this order:** bonus (Docker/CI/PDF/S3) → frontend polish → AWS deployment. **Never cut:** atomic confirm transaction, negative-stock guard, product snapshot fields.

---

## 7. Tech Stack Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Backend framework | Express.js + TypeScript | Simpler setup than NestJS for 48h; less boilerplate |
| ORM | Prisma | Type-safe, great migration DX, easy seeding |
| Validation | Zod | Works naturally with Express; generates TS types from schemas |
| Auth | JWT (`jsonwebtoken`) + bcrypt | Standard, zero-dependency approach |
| Frontend | React + TypeScript + Vite | Fast dev server, small bundle |
| HTTP client | Axios | Interceptors for auth header + global error handling |
| Styling | TailwindCSS | Fastest path to a clean admin UI |
| Deployment | Render (backend) + Neon (DB) + Vercel (frontend) | All free tier, all work together |
