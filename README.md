# Turf Booking System

**Academic Project — II B.Voc (Software Development & System Administration)**
- **Institution:** St. Joseph's College (Autonomous), Tiruchirappalli - 620 002
- **Department:** Department of B.Voc (SD & SA)
- **Register No:** 25USS122
- **Title:** Turf Booking System

---

## Abstract

The **Turf Booking System** is a database-driven web application designed to allow users to book sports turfs online 24/7. It enables customers to check real-time turf availability, select preferred dates, playing durations, and time slots, complete simulated online/UPI/cash payments, and receive instant printable confirmations. Administrators can manage turfs, images, pricing, time slots, bookings, customers, payments, and automated reports through a protected admin dashboard.

---

## Existing System vs. Proposed System

### Existing System Limitations
- Manual bookings via phone calls, WhatsApp messages, and physical registers
- High chance of double bookings and human errors
- Time-consuming availability verification with no real-time updates
- Difficult record maintenance and limited payment options

### Proposed System Advantages
- Online booking available **24/7**
- **Real-time slot availability** backed by MySQL
- **Prevents double bookings** using InnoDB row locks (`FOR UPDATE`) and a database unique constraint (`uq_active_booking_slot`)
- **Simulated payment options** (UPI, Online Payment Simulation, Cash at Venue) with transaction references
- **Easy booking management** for customers and administrators
- **Reduces paperwork** with printable receipts and automatic CSV/printable report generation

---

## Hardware & Software Requirements

### Hardware Requirements
- **Processor:** Intel Core i3 or above
- **RAM:** 4 GB (8 GB recommended)
- **Storage:** 250 GB HDD or 128 GB SSD
- **Monitor:** 1366×768 or higher
- **Peripherals:** Keyboard and Mouse
- **Network:** Internet / Localhost connection

### Software Requirements
- **Operating System:** Windows 10/11 or Linux
- **Frontend:** HTML5, CSS3, JavaScript (Vanilla)
- **Backend:** PHP (8.x recommended via XAMPP)
- **Database:** MySQL / MariaDB
- **Web Server:** XAMPP (Apache + MySQL)
- **Database Tool:** phpMyAdmin
- **Browser:** Google Chrome, Microsoft Edge, or Mozilla Firefox

---

## XAMPP Installation & Setup Instructions

1. **Install & Start XAMPP**
   - Download and install XAMPP for Windows (`https://www.apachefriends.org`).
   - Open **XAMPP Control Panel** and click **Start** on both **Apache** and **MySQL**.

2. **Place Project in `htdocs`**
   - Copy the entire `turf-booking-system` folder into:
     ```text
     C:\xampp\htdocs\turf-booking-system
     ```

3. **Create & Import Database via phpMyAdmin**
   - Open `http://localhost/phpmyadmin` in your browser.
   - Click the **Import** tab at the top.
   - Choose `C:\xampp\htdocs\turf-booking-system\database\turf_booking_system.sql`.
   - Click **Go / Import**. This automatically creates the `turf_booking_system` database, all 6 tables (`users`, `admins`, `turfs`, `turf_slots`, `bookings`, `payments`), constraints, and sample Tiruchirappalli turfs, slots, users, and bookings.

4. **Verify Database Configuration**
   - Open `config/database.php` and ensure credentials match your XAMPP MySQL settings (default XAMPP values are already configured):
     - Host: `127.0.0.1`
     - User: `root`
     - Password: `""` (empty)
     - Database: `turf_booking_system`

5. **Launch Application**
   - User Website: `http://localhost/turf-booking-system/`
   - Admin Panel: `http://localhost/turf-booking-system/admin/login.php`

---

## Default Testing Credentials

### Admin Login (`admin/login.php`)
- **Username:** `admin` (or `admin@turfbooking.com`)
- **Password:** `admin123`

### Demo Customer Login (`login.php`)
- **Email:** `arjun@example.com`
- **Password:** `user123`

*(You can also register any new player account via `register.php`.)*

---

## Database Tables (`turf_booking_system`)

1. `users` — Registered customer accounts (`password_hash` via bcrypt, status control)
2. `admins` — Separate administrator accounts
3. `turfs` — Turf arenas, sport types, locations, facilities, hourly pricing, images
4. `turf_slots` — Per-turf hourly slots (`start_time`, `end_time`, active toggle)
5. `bookings` — Reservations with `uq_active_booking_slot` preventing duplicate active slot bookings
6. `payments` — Simulated UPI, Cash, and Online payment records with unique `transaction_ref`
