# VoltCraft Electronics — Sales & Repair Shop (PERN Stack)

A complete, responsive, production-ready full-stack web application for a **local electronics sales and repair shop**, built with:
- **Frontend:** React 18 (Vite + TypeScript) + CSS Modules (`variables.css` design system, **no Tailwind CSS**) + React Router v7 + Lucide Icons
- **Backend:** Node.js + Express (TypeScript) + PostgreSQL (`pg`)
- **Payments:** Paytm Payment Gateway (`paytmchecksum`) with staging/live env toggle & local mock mode
- **Customer Auth:** Mobile Number + Password + OTP verification (Registration & Forgot Password) with Amazon-style checkout login gate (`user_token` `httpOnly` cookie)
- **Admin Auth:** Isolated Admin-only JWT in `httpOnly` cookie (`admin_token`), bcrypt password hashing
- **Security:** Zod validation, 100% parameterized SQL queries, `helmet`, strict CORS restricted to `FRONTEND_URL`, and rate limiting on auth, OTP, booking, and tracking endpoints

---

## Project Structure

```text
.
├── backend/
│   ├── src/
│   │   ├── config/env.ts          # Zod-validated env config (mock modes disabled in prod)
│   │   ├── db/
│   │   │   ├── pool.ts            # PostgreSQL Pool (pg) & health check
│   │   │   ├── schema.sql         # 8 normalized tables + indexes + updated_at triggers
│   │   │   ├── migrate.ts         # Schema migration runner
│   │   │   └── seed.ts            # Idempotent seed (1 admin, 10 products, 2 orders, 2 repairs)
│   │   ├── lib/paytm.ts           # Paytm checksum, initiateTransaction & /v3/order/status
│   │   ├── middleware/
│   │   │   ├── auth.ts            # Customer JWT cookie guard (user_token)
│   │   │   ├── adminAuth.ts       # Admin JWT cookie guard (admin_token)
│   │   │   └── errorHandler.ts    # Zod, AppError, CORS & global error handler
│   │   ├── routes/
│   │   │   ├── health.routes.ts   # GET /api/health
│   │   │   ├── products.routes.ts # Public catalog, categories, slug detail
│   │   │   ├── auth.routes.ts     # Customer OTP, register, login, forgot password
│   │   │   ├── services.routes.ts # Repair booking & status lookup
│   │   │   ├── orders.routes.ts   # Delivery config, checkout (auth-gated), track order
│   │   │   ├── payments.routes.ts # Paytm callback, checksum/S2S verify, atomic stock
│   │   │   └── admin.routes.ts    # Protected dashboard, CRUD, orders, repairs
│   │   ├── app.ts
│   │   └── server.ts
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth/              # RequireUserAuth checkout gate
│   │   │   ├── common/            # StockBadge, Loading/Error/Empty StateViews
│   │   │   ├── layout/            # Navbar (cart badge + account menu), Footer, Layout
│   │   │   └── products/          # ProductCard
│   │   ├── context/               # AuthContext, AdminAuthContext, CartContext
│   │   ├── lib/                   # api.ts, adminApi.ts, format.ts
│   │   ├── pages/                 # Home, Products, Detail, Cart, Checkout, OrderResult,
│   │   │                          # TrackOrder, RepairBooking, TrackRepair, Login, Register,
│   │   │                          # ForgotPassword, and pages/admin/*
│   │   ├── styles/                # variables.css design tokens & global.css
│   │   ├── types/                 # Product, Auth, Service, Order, Admin types
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── .env.example
│   ├── package.json
│   └── vite.config.ts
└── README.md
```

---

## Phase Completion Status

- [x] **Phase 1:** Project Setup, Database Schema & Seed Data
- [x] **Phase 2:** Product Selling Storefront & Shopping Cart
- [x] **Extra:** Customer Login / Registration / Forgot Password (Mobile + OTP) & Checkout Gate
- [x] **Phase 3:** Online Service / Repair Booking & Status Lookup
- [x] **Phase 4:** Home Delivery Checkout, Paytm Payment, Atomic Stock & Order Tracking
- [x] **Phase 5:** Protected Admin Panel (`/admin`)
- [x] **Phase 6:** Security Polish, Build Verification & Final Documentation

---

## Local Setup Guide

### 1. Copy Environment Files
**Windows PowerShell:**
```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```
*(macOS/Linux: use `cp` instead of `Copy-Item`.)*

Update `DATABASE_URL` in `backend/.env` with your PostgreSQL password.

### 2. Install Dependencies
```powershell
npm install --prefix backend
npm install --prefix frontend
```

### 3. Create Database, Migrate & Seed
In PostgreSQL (`pgAdmin` or `psql`):
```sql
CREATE DATABASE voltcraft_electronics;
```
Then run (from `backend/`):
```powershell
cd backend
npm run db:setup
```
Seeded demo data:
- **Admin:** `admin@voltcraft.local` / `ChangeMe@12345` *(configurable in `backend/.env`)*
- **10 Products:** includes 1 low-stock keyboard (`stock_qty: 3`) and 1 out-of-stock 27" monitor (`stock_qty: 0`)
- **Orders:** `ORD-2026-1001` / `9876543210` (`PACKED`), `ORD-2026-1002` / `9811223344` (`OUT_FOR_DELIVERY`)
- **Repairs:** `REP-2026-2001` / `9876501234` (`DIAGNOSING`), `REP-2026-2002` / `9899001122` (`READY`)

### 4. Run Dev Servers (Two Terminals)
Terminal 1 (Backend — `http://localhost:5000`):
```powershell
cd "c:\Users\JMD\Desktop\Electronics Eccommerce\backend"
npm run dev
```
Terminal 2 (Frontend — `http://localhost:5173`):
```powershell
cd "c:\Users\JMD\Desktop\Electronics Eccommerce\frontend"
npm run dev
```

---

## API Endpoint Summary

| Group | Method & Path | Auth | Notes |
| --- | --- | --- | --- |
| Health | `GET /api/health` | Public | DB status & Paytm mode |
| Products | `GET /api/products` | Public | Filter, search, in-stock, sort, paginate |
| Products | `GET /api/products/categories` | Public | Active categories with counts |
| Products | `GET /api/products/:slug` | Public | Full detail + specs + live stock |
| Customer Auth | `POST /api/auth/send-otp` | Public (rate-limited) | `REGISTER` / `RESET_PASSWORD` |
| Customer Auth | `POST /api/auth/register` | Public (rate-limited) | Verifies mobile OTP |
| Customer Auth | `POST /api/auth/login` | Public (rate-limited) | Sets `user_token` cookie |
| Customer Auth | `POST /api/auth/forgot-password/reset` | Public (rate-limited) | Verifies OTP & updates password |
| Customer Auth | `POST /api/auth/logout`, `GET /api/auth/me` | Cookie | Customer session |
| Repairs | `POST /api/services/book` | Public (rate-limited) | Generates `REP-YYYY-XXXX` |
| Repairs | `GET /api/services/track` | Public (rate-limited) | `?ticketCode=...&phone=...` |
| Orders | `GET /api/orders/delivery-config` | Public | Allowed pincodes & fee rules |
| Orders | `POST /api/orders/checkout` | Customer (`user_token`) | Authoritative DB prices + Paytm token |
| Orders | `GET /api/orders/track` | Public (rate-limited) | `?orderCode=...&phone=...` |
| Payments | `POST /api/payments/paytm/callback` | Gateway / Mock | Checksum + S2S verify + atomic stock |
| Admin | `POST /api/admin/login`, `logout`, `GET /me` | Admin (rate-limited) | Sets `admin_token` cookie |
| Admin | `GET /api/admin/dashboard` | Admin (`admin_token`) | KPIs + low-stock alerts |
| Admin | `GET/POST/PATCH/DELETE /api/admin/products` | Admin (`admin_token`) | Full CRUD + soft-delete |
| Admin | `GET /api/admin/orders`, `PATCH /:id/status` | Admin (`admin_token`) | Manage fulfillment status |
| Admin | `GET /api/admin/services`, `PATCH /:id` | Admin (`admin_token`) | Update status, estimate, admin note |

---

## PhonePe Payment Gateway Setup (Option 1)

1. **Local dev (no PhonePe account needed yet):** Keep `PHONEPE_MOCK=true` and `OTP_MOCK=true` in `backend/.env`.
2. **PhonePe Sandbox:**
   - Sign in to the PhonePe Business Developer Dashboard and copy your Sandbox `Merchant ID`, `Salt Key`, and `Salt Index`.
   - Expose your local backend with HTTPS (e.g. `ngrok http 5000`) and set in `backend/.env`:
     ```env
     PHONEPE_ENV=sandbox
     PHONEPE_MOCK=false
     PHONEPE_MERCHANT_ID=<your_sandbox_merchant_id>
     PHONEPE_SALT_KEY=<your_sandbox_salt_key>
     PHONEPE_SALT_INDEX=1
     PHONEPE_CALLBACK_URL=https://<your-public-url>/api/payments/phonepe/callback
     ```
3. **Production Go-Live:**
   - Set `NODE_ENV=production` (automatically forces `PHONEPE_MOCK=false` and `OTP_MOCK=false`, and enables `secure: true` cookies).
   - Set `PHONEPE_ENV=production` and live `PHONEPE_MERCHANT_ID`, `PHONEPE_SALT_KEY`, and `PHONEPE_SALT_INDEX`.
   - Configure a real SMS gateway (Fast2SMS / MSG91 / Twilio) inside `backend/src/routes/auth.routes.ts` where marked `TODO`.

---

## Production Build & Deployment

```powershell
# Typecheck & build both apps
npm run build --prefix backend
npm run build --prefix frontend
```
- **Backend:** Deploy `/backend` on Render / Railway / VPS (`npm run build && npm start`), run `npm run db:migrate` against managed PostgreSQL (Neon / Supabase / RDS / Render Postgres).
- **Frontend:** Deploy `/frontend/dist` on Vercel / Netlify / Cloudflare Pages with `VITE_API_BASE_URL` pointing to your deployed backend `/api` URL.
