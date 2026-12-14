# Turf Booking System (React.js + Express + MySQL)

**Academic Project — II B.Voc (Software Development & System Administration)**
- **Institution:** St. Joseph's College (Autonomous), Tiruchirappalli - 620 002
- **Department:** Department of B.Voc (SD & SA)
- **Register No:** 25USS122
- **Title:** Turf Booking System

---

## Tech Stack

- **Frontend:** React.js 18 (Vite, React Router v6, Lucide Icons, Custom Responsive Dark Navy & Emerald CSS3)
- **Backend:** Node.js + Express.js REST API (JWT Authentication, Bcrypt Password Hashing, Multer Image Uploads)
- **Database:** MySQL / MariaDB (`mysql2/promise` with parameterized queries & InnoDB row locking)
- **Database Tool:** XAMPP MySQL + phpMyAdmin

---

## Quick Setup & Run Instructions

### 1. Start MySQL & Import Database
1. Start **MySQL** in **XAMPP Control Panel** (`C:\xampp\xampp-control.exe`).
2. Open `http://localhost/phpmyadmin` and import `database/turf_booking_system.sql` (or run via MySQL CLI).
3. Configure database credentials in `server/.env` if needed (copy `server/.env.example` — defaults to `127.0.0.1:3306`, user `root`, empty password, DB `turf_booking_system`).

### 2. Install Dependencies & Launch
```bash
npm run install:all
npm run dev
```
- **React Frontend (Vite):** `http://localhost:5173`
- **Express API Server:** `http://localhost:5000`

### 3. Production Build (Single Server)
```bash
npm run build
npm start
```
Serves both the API and the compiled React `client/dist` bundle from `http://localhost:5000`.

### 4. Deploy on Vercel
- `vercel.json` builds `client/` into `client/dist` and routes `/api/*` to the serverless Express entrypoint `api/index.js`.
- If cloud MySQL env vars (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASS`, `DB_NAME`, `JWT_SECRET`) are set in Vercel Project Settings, it connects to your cloud MySQL database; if `DB_HOST` is omitted on Vercel, an automatic in-memory demo store powers the preview immediately.

---

## Default Testing Credentials

- **Admin Panel (`/admin/login`):** Username `admin` (or `admin@turfbooking.com`) / Password `admin123`
- **Demo Player (`/login`):** Email `arjun@example.com` / Password `user123`

---

## Key Features Implemented

- **User Module:** Registration, Login, Dashboard, Search & Filter Turfs, Turf Details with Live Slots, Real-Time Slot Booking, Automatic Price Calculation, Booking History, Instant Cancellation (releases slot in MySQL), Printable Confirmation Receipt.
- **Double-Booking Prevention:** Atomic MySQL transactions (`FOR UPDATE`) + database constraint (`uq_active_booking_slot`) across single and multi-hour durations.
- **Simulated Payment Module:** UPI Payment, Cash at Venue, and Online Payment Simulation (including success/failure testing) with unique `transaction_ref`.
- **Admin Module:** Separate Admin Login, 7-KPI Dashboard, Add/Edit/Delete Turf + Image Upload, Manage Time Slots, Confirm/Cancel Bookings, Manage Customers (Activate/Block), Manage Payments (Paid/Refunded), Date-Range Reports + Print + CSV Export.
