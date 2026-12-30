# HemantAC Electronics — AC Repair & Electronics Store

**Business:** NANDINI ENTERPRISES (Dabra, Gwalior, Madhya Pradesh)

---

## 1. Iss Website Ka Kaam Kya Hai?

**HemantAC Electronics** ek complete local **AC repair, spare parts & electronics sales** web application hai. Yeh customers aur shop owner (admin) dono ka kaam aasaan banati hai:

- **Electronics & Spare Parts Storefront:** AC spare parts (gas, copper pipe, components), washing machine/refrigerator parts, aur genuine electronics & accessories ko category, search, stock status aur sorting ke saath browse aur order karne ki suvidha.
- **Amazon / Flipkart–Style Multi-Angle Product Gallery:** Har product page par multiple angle thumbnails (hover/click switch), prev/next navigation, aur fullscreen zoom lightbox.
- **AC & Electronics Repair Booking:** Customers ghar baithe pickup ya drop-off repair slot book kar sakte hain aur instant ticket ID (`REP-YYYY-XXXX`) milta hai.
- **Live Order & Repair Tracking:** Customer apne **Order ID / Ticket ID + Mobile Number** se live status track kar sakte hain.
- **Customer Account (Mobile + OTP + Password):** Secure registration, login, aur forgot password flow checkout gate ke saath.
- **Admin Panel (`/admin`):** Shop owner ek hi dashboard se:
  - Products add/edit/soft-delete aur stock manage kar sakte hain
  - **Direct Photo Upload buttons** se main photo & multi-angle gallery photos upload kar sakte hain (koi URL paste karne ki zaroorat nahi)
  - Orders ki fulfillment status update kar sakte hain
  - Repair tickets update kar sakte hain — aur status **`READY`** hote hi **WhatsApp share button** se customer ko pre-filled message bhej sakte hain

---

## 2. Isse Kaise Use Karein?

### A. Local Setup (Developer / Testing ke liye)

1. **Environment files copy karein:**
   ```powershell
   Copy-Item backend\.env.example backend\.env
   Copy-Item frontend\.env.example frontend\.env
   ```
   `backend/.env` mein apna PostgreSQL `DATABASE_URL` update karein.

2. **Dependencies install karein:**
   ```powershell
   npm install --prefix backend
   npm install --prefix frontend
   ```

3. **Database create, migrate aur seed karein:**
   PostgreSQL mein database banayein:
   ```sql
   CREATE DATABASE voltcraft_electronics;
   ```
   Phir backend se run karein:
   ```powershell
   cd backend
   npm run db:setup
   ```

4. **Servers start karein (2 terminals):**
   - **Backend (`http://localhost:5000`):**
     ```powershell
     cd backend
     npm run dev
     ```
   - **Frontend (`http://localhost:5173`):**
     ```powershell
     cd frontend
     npm run dev
     ```

### B. Customer Use Kaise Karein

1. **Shop / Products:** `http://localhost:5173/products` par jayein, search/filter/sort use karein, product khol kar multi-angle gallery aur specs dekhein, aur **Add to Cart** karein.
2. **Checkout & Order:** Cart se **Checkout** par jayein, mobile number se login/register karein, delivery address & pincode daalkar payment complete karein.
3. **Order Track:** `/track-order` par Order ID aur phone number daalkar live status dekhein.
4. **Repair Book & Track:** `/repair` par device & issue details bhar kar repair book karein, aur `/track-repair` par ticket ID + phone number se progress dekhein.

### C. Admin Panel Use Kaise Karein

1. `http://localhost:5173/login` open karein aur admin credentials se sign in karein (`ADMIN_EMAIL` / `ADMIN_PASSWORD` from `backend/.env`).
2. **Overview (`/admin`):** Today's orders, total paid revenue, low-stock alerts aur pending repairs dekhein.
3. **Products & Stock (`/admin/products`):** Product add/edit karein, **Upload Photo** & **Upload Gallery Photos** buttons se direct images upload karein, stock update karein ya product hide/show karein.
4. **Orders (`/admin/orders`):** Order status (`PLACED`, `CONFIRMED`, `PACKED`, `OUT_FOR_DELIVERY`, `DELIVERED`, `CANCELLED`) aur admin notes manage karein.
5. **Repair Tickets (`/admin/services`):** Ticket status, estimated cost aur technician note update karein. Status **`READY`** hote hi green **WhatsApp** button par click karke customer ko ready notification bhej dein.

---

## 3. Tech Stack

- **Frontend:** React 18, TypeScript, Vite, React Router v7, CSS Modules (custom design tokens in `variables.css`), Lucide Icons
- **Backend:** Node.js, Express, TypeScript (`tsx`), Zod validation, Helmet, CORS, Express Rate Limit, Cookie Parser
- **Database:** PostgreSQL (`pg`) with normalized schema, indexes, triggers & JSONB (specs & multi-image galleries)
- **Authentication & Security:** JWT in `httpOnly` cookies (`user_token` & `admin_token`), `bcryptjs` password hashing, Mobile + OTP flow, 100% parameterized SQL queries
- **Media & Uploads:** Authenticated admin image upload API (`POST /api/admin/upload-image`) with static `/uploads` serving (JPG, PNG, WebP, GIF, max 5 MB)
- **Payments & Messaging:** Razorpay / PhonePe payment integration support (with local mock mode for development) & one-click WhatsApp (`wa.me`) repair-ready alerts
- **Real-Time Updates:** Server-Sent Events (SSE) via `/api/events`
