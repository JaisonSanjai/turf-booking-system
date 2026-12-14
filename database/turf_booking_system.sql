-- ============================================================================
-- Turf Booking System - Complete MySQL Database Schema & Seed Data
-- Project: Turf Booking System (II B.Voc SD & SA - Reg No: 25USS122)
-- Institution: St. Joseph's College (Autonomous), Tiruchirappalli - 620 002
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `turf_booking_system`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `turf_booking_system`;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS `payments`;
DROP TABLE IF EXISTS `bookings`;
DROP TABLE IF EXISTS `turf_slots`;
DROP TABLE IF EXISTS `turfs`;
DROP TABLE IF EXISTS `admins`;
DROP TABLE IF EXISTS `users`;
SET FOREIGN_KEY_CHECKS = 1;

-- ----------------------------------------------------------------------------
-- 1. Table: users
-- ----------------------------------------------------------------------------
CREATE TABLE `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `full_name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(120) NOT NULL,
  `phone` VARCHAR(20) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `city` VARCHAR(80) NOT NULL DEFAULT 'Tiruchirappalli',
  `status` ENUM('active', 'blocked') NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`),
  INDEX `idx_users_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. Table: admins
-- ----------------------------------------------------------------------------
CREATE TABLE `admins` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `full_name` VARCHAR(100) NOT NULL,
  `username` VARCHAR(60) NOT NULL,
  `email` VARCHAR(120) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` VARCHAR(50) NOT NULL DEFAULT 'Super Admin',
  `last_login` DATETIME NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admins_username` (`username`),
  UNIQUE KEY `uq_admins_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. Table: turfs
-- ----------------------------------------------------------------------------
CREATE TABLE `turfs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `turf_name` VARCHAR(150) NOT NULL,
  `sport_type` VARCHAR(100) NOT NULL DEFAULT 'Football / Box Cricket',
  `location` VARCHAR(150) NOT NULL,
  `address` TEXT NOT NULL,
  `description` TEXT NOT NULL,
  `facilities` TEXT NOT NULL,
  `surface_type` VARCHAR(100) NOT NULL DEFAULT 'FIFA Grade Artificial Grass',
  `dimensions` VARCHAR(80) NOT NULL DEFAULT '100 ft x 60 ft',
  `price_per_hour` DECIMAL(10,2) NOT NULL,
  `image_path` VARCHAR(255) NOT NULL DEFAULT 'assets/images/turf-1.jpg',
  `open_time` TIME NOT NULL DEFAULT '06:00:00',
  `close_time` TIME NOT NULL DEFAULT '23:00:00',
  `status` ENUM('available', 'maintenance') NOT NULL DEFAULT 'available',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_turfs_status` (`status`),
  INDEX `idx_turfs_location` (`location`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. Table: turf_slots
-- ----------------------------------------------------------------------------
CREATE TABLE `turf_slots` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `turf_id` INT UNSIGNED NOT NULL,
  `start_time` TIME NOT NULL,
  `end_time` TIME NOT NULL,
  `slot_label` VARCHAR(50) NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_turf_slot_time` (`turf_id`, `start_time`, `end_time`),
  INDEX `idx_slots_turf_active` (`turf_id`, `is_active`),
  CONSTRAINT `fk_slots_turf` FOREIGN KEY (`turf_id`) REFERENCES `turfs` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. Table: bookings
--    active_flag = 1 for Pending/Confirmed bookings, NULL when Cancelled.
--    Unique index uq_active_booking_slot physically blocks duplicate active
--    bookings for the exact same turf, date, and slot while preserving history.
-- ----------------------------------------------------------------------------
CREATE TABLE `bookings` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `booking_code` VARCHAR(35) NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `turf_id` INT UNSIGNED NOT NULL,
  `slot_id` INT UNSIGNED NOT NULL,
  `booking_date` DATE NOT NULL,
  `start_time` TIME NOT NULL,
  `end_time` TIME NOT NULL,
  `duration_hours` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `customer_name` VARCHAR(100) NOT NULL,
  `customer_phone` VARCHAR(20) NOT NULL,
  `customer_email` VARCHAR(120) NOT NULL,
  `team_name` VARCHAR(100) NULL DEFAULT NULL,
  `notes` TEXT NULL,
  `price_per_hour` DECIMAL(10,2) NOT NULL,
  `total_amount` DECIMAL(10,2) NOT NULL,
  `booking_status` ENUM('Pending', 'Confirmed', 'Cancelled') NOT NULL DEFAULT 'Pending',
  `payment_status` ENUM('Pending', 'Paid', 'Failed', 'Refunded') NOT NULL DEFAULT 'Pending',
  `active_flag` TINYINT(1) NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_booking_code` (`booking_code`),
  UNIQUE KEY `uq_active_booking_slot` (`turf_id`, `booking_date`, `slot_id`, `active_flag`),
  INDEX `idx_bookings_lookup` (`turf_id`, `booking_date`, `booking_status`),
  INDEX `idx_bookings_user` (`user_id`, `created_at`),
  INDEX `idx_bookings_date` (`booking_date`),
  CONSTRAINT `fk_bookings_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_bookings_turf` FOREIGN KEY (`turf_id`) REFERENCES `turfs` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_bookings_slot` FOREIGN KEY (`slot_id`) REFERENCES `turf_slots` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. Table: payments
-- ----------------------------------------------------------------------------
CREATE TABLE `payments` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `booking_id` INT UNSIGNED NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `amount` DECIMAL(10,2) NOT NULL,
  `payment_method` ENUM('UPI', 'Cash', 'Online Simulation') NOT NULL,
  `upi_id` VARCHAR(100) NULL DEFAULT NULL,
  `transaction_ref` VARCHAR(60) NOT NULL,
  `payment_status` ENUM('Pending', 'Paid', 'Failed', 'Refunded') NOT NULL DEFAULT 'Pending',
  `paid_at` DATETIME NULL DEFAULT NULL,
  `remarks` VARCHAR(255) NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_transaction_ref` (`transaction_ref`),
  INDEX `idx_payments_booking` (`booking_id`),
  INDEX `idx_payments_status` (`payment_status`),
  CONSTRAINT `fk_payments_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_payments_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- Seed Data
-- Default Admin Login -> username: admin | email: admin@turfbooking.com | password: admin123
-- Demo User Login     -> email: arjun@example.com | password: user123
-- ============================================================================

INSERT INTO `admins` (`id`, `full_name`, `username`, `email`, `password_hash`, `role`) VALUES
(1, 'System Administrator', 'admin', 'admin@turfbooking.com', '$2y$10$5qPLg73aR5fnSLa4flro2ud/RKI/uwMWVpjrXzk5eGL2dRID.7/8K', 'Super Admin');

INSERT INTO `users` (`id`, `full_name`, `email`, `phone`, `password_hash`, `city`, `status`) VALUES
(1, 'Arjun Kumar', 'arjun@example.com', '9876543210', '$2y$10$D9X4jQTlPCrLkpm47Pc/cuepJwj3bRcyjWDNJeTC8qPD0Oxcq.QS2', 'Tiruchirappalli', 'active'),
(2, 'Karthik Raja', 'karthik@example.com', '9842156789', '$2y$10$D9X4jQTlPCrLkpm47Pc/cuepJwj3bRcyjWDNJeTC8qPD0Oxcq.QS2', 'Tiruchirappalli', 'active'),
(3, 'Priya Dharshini', 'priya@example.com', '9789012345', '$2y$10$D9X4jQTlPCrLkpm47Pc/cuepJwj3bRcyjWDNJeTC8qPD0Oxcq.QS2', 'Tiruchirappalli', 'active');

INSERT INTO `turfs` (`id`, `turf_name`, `sport_type`, `location`, `address`, `description`, `facilities`, `surface_type`, `dimensions`, `price_per_hour`, `image_path`, `open_time`, `close_time`, `status`) VALUES
(1, 'Trichy Strikers 7s Arena', '7-a-Side Football / Futsal', 'Chathiram Bus Stand, Tiruchirappalli', 'No. 24, Near Chathiram Bus Stand, Teppakulam Road, Tiruchirappalli - 620002', 'Premier FIFA-quality 7-a-side artificial grass turf equipped with high-lumen anti-glare LED floodlights, shock-absorbing rubber infill, and shaded player dugouts for evening leagues and friendly matches.', 'LED Floodlights, Drinking Water, Changing Room, Parking, First Aid Kit, Washrooms, Bibs & Football Provided', 'FIFA Quality Pro 50mm Grass', '120 ft x 75 ft', 1200.00, 'assets/images/turf-1.jpg', '06:00:00', '23:00:00', 'available'),
(2, 'Thillai Nagar Box Cricket & Turf Hub', 'Box Cricket / Multi-Sport', 'Thillai Nagar, Tiruchirappalli', '11th Cross East, Thillai Nagar Main Road, Tiruchirappalli - 620018', 'All-weather netted box cricket and multi-sport arena featuring high-tension overhead safety nets, crisp pitch markings, digital scoreboard screen, and cool hydration lounge.', 'Overhead Floodlights, Cricket Kit & Stumps, Drinking Water, CCTV Security, Parking, Spectator Seating', 'High-Density 40mm Multi-Sport Turf', '100 ft x 55 ft', 950.00, 'assets/images/turf-2.jpg', '06:00:00', '23:00:00', 'available'),
(3, 'K.K. Nagar Premier Football Ground', '9-a-Side Football / Tournaments', 'K.K. Nagar, Tiruchirappalli', 'Plot 8, Airport Road Junction, K.K. Nagar, Tiruchirappalli - 620021', 'Expansive tournament-grade turf built for 7v7 and 9v9 matches, corporate cups, and college championships. Includes dedicated warm-up zone, referee podium, and locker showers.', 'Stadium Floodlights, Locker & Showers, Free Wi-Fi, Parking, First Aid & Ice Box, Cafeteria Refreshments', 'Dual-Fiber Shock-Pad Synthetic Turf', '150 ft x 90 ft', 1500.00, 'assets/images/turf-3.jpg', '06:00:00', '23:00:00', 'available'),
(4, 'Cantonment Night Turf Zone', '5-a-Side Futsal / Box Cricket', 'Cantonment, Tiruchirappalli', 'No. 14, Williams Road, Cantonment, Tiruchirappalli - 620001', 'Sleek urban 5-a-side turf in the heart of Cantonment designed for fast-paced evening futsal and corporate box cricket with cushioned sidelines and instant online slot check-in.', 'Anti-Glare Floodlights, Turf Shoes Rental, RO Drinking Water, Restrooms, Two & Four-Wheeler Parking', '50mm Monofilament Eco Grass', '90 ft x 50 ft', 1000.00, 'assets/images/turf-4.jpg', '06:00:00', '23:00:00', 'available');

-- Generate 17 hourly slots (06:00 AM - 11:00 PM) for Turf 1
INSERT INTO `turf_slots` (`turf_id`, `start_time`, `end_time`, `slot_label`, `is_active`) VALUES
(1, '06:00:00', '07:00:00', '06:00 AM - 07:00 AM', 1),
(1, '07:00:00', '08:00:00', '07:00 AM - 08:00 AM', 1),
(1, '08:00:00', '09:00:00', '08:00 AM - 09:00 AM', 1),
(1, '09:00:00', '10:00:00', '09:00 AM - 10:00 AM', 1),
(1, '10:00:00', '11:00:00', '10:00 AM - 11:00 AM', 1),
(1, '11:00:00', '12:00:00', '11:00 AM - 12:00 PM', 1),
(1, '12:00:00', '13:00:00', '12:00 PM - 01:00 PM', 1),
(1, '13:00:00', '14:00:00', '01:00 PM - 02:00 PM', 1),
(1, '14:00:00', '15:00:00', '02:00 PM - 03:00 PM', 1),
(1, '15:00:00', '16:00:00', '03:00 PM - 04:00 PM', 1),
(1, '16:00:00', '17:00:00', '04:00 PM - 05:00 PM', 1),
(1, '17:00:00', '18:00:00', '05:00 PM - 06:00 PM', 1),
(1, '18:00:00', '19:00:00', '06:00 PM - 07:00 PM', 1),
(1, '19:00:00', '20:00:00', '07:00 PM - 08:00 PM', 1),
(1, '20:00:00', '21:00:00', '08:00 PM - 09:00 PM', 1),
(1, '21:00:00', '22:00:00', '09:00 PM - 10:00 PM', 1),
(1, '22:00:00', '23:00:00', '10:00 PM - 11:00 PM', 1);

-- Generate 17 hourly slots for Turf 2, 3, and 4 using Turf 1 as template
INSERT INTO `turf_slots` (`turf_id`, `start_time`, `end_time`, `slot_label`, `is_active`)
SELECT 2, `start_time`, `end_time`, `slot_label`, 1 FROM `turf_slots` WHERE `turf_id` = 1;

INSERT INTO `turf_slots` (`turf_id`, `start_time`, `end_time`, `slot_label`, `is_active`)
SELECT 3, `start_time`, `end_time`, `slot_label`, 1 FROM `turf_slots` WHERE `turf_id` = 1;

INSERT INTO `turf_slots` (`turf_id`, `start_time`, `end_time`, `slot_label`, `is_active`)
SELECT 4, `start_time`, `end_time`, `slot_label`, 1 FROM `turf_slots` WHERE `turf_id` = 1;

-- Sample Bookings (relative to CURDATE() so Today's Bookings & reports always have realistic records)
INSERT INTO `bookings` (`id`, `booking_code`, `user_id`, `turf_id`, `slot_id`, `booking_date`, `start_time`, `end_time`, `duration_hours`, `customer_name`, `customer_phone`, `customer_email`, `team_name`, `notes`, `price_per_hour`, `total_amount`, `booking_status`, `payment_status`, `active_flag`) VALUES
(1, 'TBS-1001', 1, 1, (SELECT id FROM `turf_slots` WHERE `turf_id` = 1 AND `start_time` = '18:00:00' LIMIT 1), CURDATE(), '18:00:00', '19:00:00', 1, 'Arjun Kumar', '9876543210', 'arjun@example.com', 'Josephite FC', 'Evening 7s practice match', 1200.00, 1200.00, 'Confirmed', 'Paid', 1),
(2, 'TBS-1002', 2, 2, (SELECT id FROM `turf_slots` WHERE `turf_id` = 2 AND `start_time` = '19:00:00' LIMIT 1), CURDATE(), '19:00:00', '20:00:00', 1, 'Karthik Raja', '9842156789', 'karthik@example.com', 'Thillai Titans', 'Box cricket friendly - Cash at venue', 950.00, 950.00, 'Pending', 'Pending', 1),
(3, 'TBS-1003', 3, 3, (SELECT id FROM `turf_slots` WHERE `turf_id` = 3 AND `start_time` = '20:00:00' LIMIT 1), DATE_ADD(CURDATE(), INTERVAL 1 DAY), '20:00:00', '22:00:00', 2, 'Priya Dharshini', '9789012345', 'priya@example.com', 'Trichy Blazers', '2-hour tournament warm-up', 1500.00, 3000.00, 'Confirmed', 'Paid', 1),
(4, 'TBS-1004', 1, 4, (SELECT id FROM `turf_slots` WHERE `turf_id` = 4 AND `start_time` = '07:00:00' LIMIT 1), DATE_SUB(CURDATE(), INTERVAL 2 DAY), '07:00:00', '08:00:00', 1, 'Arjun Kumar', '9876543210', 'arjun@example.com', 'Josephite FC', 'Cancelled due to schedule change', 1000.00, 1000.00, 'Cancelled', 'Refunded', NULL);

-- Sample Payments matching above bookings
INSERT INTO `payments` (`id`, `booking_id`, `user_id`, `amount`, `payment_method`, `upi_id`, `transaction_ref`, `payment_status`, `paid_at`, `remarks`) VALUES
(1, 1, 1, 1200.00, 'UPI', 'arjun@oksbi', 'TXN-UPI-20261001', 'Paid', NOW(), 'Simulated UPI payment confirmed'),
(2, 2, 2, 950.00, 'Cash', NULL, 'CASH-REF-20261002', 'Pending', NULL, 'Pay cash at turf reception before match'),
(3, 3, 3, 3000.00, 'Online Simulation', NULL, 'TXN-ONL-20261003', 'Paid', NOW(), 'Simulated Online NetBanking/Card payment confirmed'),
(4, 4, 1, 1000.00, 'UPI', 'arjun@oksbi', 'TXN-UPI-20261004', 'Refunded', DATE_SUB(NOW(), INTERVAL 2 DAY), 'Simulated refund issued upon cancellation');
