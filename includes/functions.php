<?php
/**
 * Shared Helper Functions - Turf Booking System
 */

function e(?string $value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
}

function format_currency($amount): string
{
    return '₹' . number_format((float) $amount, 2);
}

function format_time_12h(string $time): string
{
    return date('h:i A', strtotime($time));
}

function format_date_display(string $date): string
{
    return date('d M Y', strtotime($date));
}

function format_datetime_display(?string $datetime): string
{
    if (empty($datetime)) {
        return '-';
    }
    return date('d M Y, h:i A', strtotime($datetime));
}

function parse_facilities(?string $facilities): array
{
    if (empty($facilities)) {
        return [];
    }
    $items = array_map('trim', explode(',', $facilities));
    return array_values(array_filter($items, static fn(string $item): bool => $item !== ''));
}

function turf_image_url(?string $imagePath, string $prefix = ''): string
{
    $clean = ltrim(str_replace('\\', '/', (string) $imagePath), '/');
    $fullFs = __DIR__ . '/../' . $clean;
    if ($clean !== '' && is_file($fullFs)) {
        return $prefix . $clean;
    }
    return $prefix . 'assets/images/turf-1.jpg';
}

function booking_status_badge(string $status): string
{
    return match ($status) {
        'Confirmed' => '<span class="badge badge-success">Confirmed</span>',
        'Cancelled' => '<span class="badge badge-danger">Cancelled</span>',
        default => '<span class="badge badge-warning">Pending</span>',
    };
}

function payment_status_badge(string $status): string
{
    return match ($status) {
        'Paid' => '<span class="badge badge-success">Paid</span>',
        'Failed' => '<span class="badge badge-danger">Failed</span>',
        'Refunded' => '<span class="badge badge-info">Refunded</span>',
        default => '<span class="badge badge-warning">Pending</span>',
    };
}

function generate_booking_code(mysqli $conn): string
{
    do {
        $code = 'TBS-' . date('ymd') . '-' . random_int(1000, 9999);
        $stmt = $conn->prepare('SELECT id FROM bookings WHERE booking_code = ? LIMIT 1');
        $stmt->bind_param('s', $code);
        $stmt->execute();
        $exists = $stmt->get_result()->num_rows > 0;
        $stmt->close();
    } while ($exists);

    return $code;
}

function generate_transaction_ref(mysqli $conn, string $method): string
{
    $prefix = match ($method) {
        'UPI' => 'TXN-UPI-',
        'Cash' => 'CASH-REF-',
        default => 'TXN-ONL-',
    };

    do {
        $ref = $prefix . date('Ymd') . '-' . strtoupper(bin2hex(random_bytes(3)));
        $stmt = $conn->prepare('SELECT id FROM payments WHERE transaction_ref = ? LIMIT 1');
        $stmt->bind_param('s', $ref);
        $stmt->execute();
        $exists = $stmt->get_result()->num_rows > 0;
        $stmt->close();
    } while ($exists);

    return $ref;
}

/**
 * Generates standard 1-hour slots between open_time and close_time for a turf.
 */
function generate_default_slots_for_turf(mysqli $conn, int $turfId, string $openTime = '06:00:00', string $closeTime = '23:00:00'): int
{
    $startTs = strtotime('1970-01-01 ' . $openTime);
    $endTs = strtotime('1970-01-01 ' . $closeTime);

    if ($startTs === false || $endTs === false || $endTs <= $startTs) {
        return 0;
    }

    $inserted = 0;
    $stmt = $conn->prepare('INSERT IGNORE INTO turf_slots (turf_id, start_time, end_time, slot_label, is_active) VALUES (?, ?, ?, ?, 1)');

    for ($cur = $startTs; ($cur + 3600) <= $endTs; $cur += 3600) {
        $sTime = date('H:i:s', $cur);
        $eTime = date('H:i:s', $cur + 3600);
        $label = date('h:i A', $cur) . ' - ' . date('h:i A', $cur + 3600);
        $stmt->bind_param('isss', $turfId, $sTime, $eTime, $label);
        $stmt->execute();
        if ($stmt->affected_rows > 0) {
            $inserted++;
        }
    }

    $stmt->close();
    return $inserted;
}

/**
 * Computes real-time slot availability for a given turf, date, and duration (in hours).
 * Enforces:
 * - Turf maintenance status
 * - Admin active/disabled slots
 * - Past time slots on current date
 * - Overlapping active (Pending / Confirmed) bookings
 * - Consecutive free hours when duration > 1
 */
function get_real_time_slots(mysqli $conn, int $turfId, string $bookingDate, int $durationHours = 1): array
{
    $durationHours = max(1, min(4, $durationHours));

    $turfStmt = $conn->prepare('SELECT id, turf_name, price_per_hour, open_time, close_time, status FROM turfs WHERE id = ? LIMIT 1');
    $turfStmt->bind_param('i', $turfId);
    $turfStmt->execute();
    $turf = $turfStmt->get_result()->fetch_assoc();
    $turfStmt->close();

    if (!$turf) {
        return ['turf' => null, 'slots' => [], 'maintenance' => false];
    }

    if ($turf['status'] !== 'available') {
        return ['turf' => $turf, 'slots' => [], 'maintenance' => true];
    }

    $slotStmt = $conn->prepare('SELECT id, start_time, end_time, slot_label, is_active FROM turf_slots WHERE turf_id = ? ORDER BY start_time ASC');
    $slotStmt->bind_param('i', $turfId);
    $slotStmt->execute();
    $rawSlots = $slotStmt->get_result()->fetch_all(MYSQLI_ASSOC);
    $slotStmt->close();

    $bookStmt = $conn->prepare("
        SELECT start_time, end_time, booking_status
        FROM bookings
        WHERE turf_id = ? AND booking_date = ? AND booking_status IN ('Pending', 'Confirmed')
    ");
    $bookStmt->bind_param('is', $turfId, $bookingDate);
    $bookStmt->execute();
    $activeBookings = $bookStmt->get_result()->fetch_all(MYSQLI_ASSOC);
    $bookStmt->close();

    $today = date('Y-m-d');
    $nowTime = date('H:i:s');
    $isToday = ($bookingDate === $today);
    $isPastDate = ($bookingDate < $today);

    // Index single-hour slot state by start_time for consecutive-duration verification
    $hourlyMap = [];
    foreach ($rawSlots as $s) {
        $sStart = $s['start_time'];
        $sEnd = $s['end_time'];

        $isBooked = false;
        foreach ($activeBookings as $b) {
            if ($b['start_time'] < $sEnd && $b['end_time'] > $sStart) {
                $isBooked = true;
                break;
            }
        }

        $isPast = $isPastDate || ($isToday && $sStart <= $nowTime);
        $isActive = ((int) $s['is_active'] === 1);

        $hourlyMap[$sStart] = [
            'is_active' => $isActive,
            'is_booked' => $isBooked,
            'is_past' => $isPast,
            'end_time' => $sEnd,
        ];
    }

    $resultSlots = [];
    foreach ($rawSlots as $s) {
        $sStart = $s['start_time'];
        $sEnd = $s['end_time'];
        $baseState = $hourlyMap[$sStart];

        $availability = 'available';
        $reason = 'Available for booking';

        if (!$baseState['is_active']) {
            $availability = 'disabled';
            $reason = 'Disabled by admin';
        } elseif ($baseState['is_booked']) {
            $availability = 'booked';
            $reason = 'Already booked';
        } elseif ($baseState['is_past']) {
            $availability = 'past';
            $reason = 'Time slot passed';
        } elseif ($durationHours > 1) {
            // Check consecutive hours from start_time for durationHours
            $baseTs = strtotime('1970-01-01 ' . $sStart);
            $canFitDuration = true;
            for ($h = 0; $h < $durationHours; $h++) {
                $stepTs = $baseTs + ($h * 3600);
                // Prevent crossing midnight
                if (date('Y-m-d', $stepTs) !== '1970-01-01') {
                    $canFitDuration = false;
                    break;
                }
                $stepStart = date('H:i:s', $stepTs);
                if (!isset($hourlyMap[$stepStart])) {
                    $canFitDuration = false;
                    break;
                }
                $step = $hourlyMap[$stepStart];
                if (!$step['is_active'] || $step['is_booked'] || $step['is_past']) {
                    $canFitDuration = false;
                    break;
                }
            }
            if (!$canFitDuration) {
                $availability = 'insufficient';
                $reason = "Not enough consecutive free hours for {$durationHours} hr";
            }
        }

        $effectiveEndTs = strtotime('1970-01-01 ' . $sStart) + ($durationHours * 3600);
        $effectiveEnd = date('H:i:s', $effectiveEndTs);

        $resultSlots[] = [
            'id' => (int) $s['id'],
            'start_time' => $sStart,
            'end_time' => $sEnd,
            'slot_label' => $s['slot_label'],
            'range_label' => date('h:i A', strtotime($sStart)) . ' - ' . date('h:i A', $effectiveEndTs),
            'effective_end_time' => $effectiveEnd,
            'availability' => $availability,
            'is_bookable' => ($availability === 'available'),
            'reason' => $reason,
        ];
    }

    return [
        'turf' => $turf,
        'slots' => $resultSlots,
        'maintenance' => false,
    ];
}

/**
 * Handles secure turf image uploads (JPG, PNG, WEBP, max 5MB).
 */
function handle_turf_image_upload(array $file, string $prefix = '../'): array
{
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) {
        return ['ok' => true, 'path' => null];
    }

    if (($file['error'] ?? UPLOAD_ERR_OK) !== UPLOAD_ERR_OK) {
        return ['ok' => false, 'error' => 'Image upload failed (error code ' . (int) $file['error'] . ').'];
    }

    if (($file['size'] ?? 0) > 5 * 1024 * 1024) {
        return ['ok' => false, 'error' => 'Image size must be 5 MB or smaller.'];
    }

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($file['tmp_name']);
    $allowed = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
    ];

    if (!isset($allowed[$mime])) {
        return ['ok' => false, 'error' => 'Only JPG, PNG, and WEBP turf images are allowed.'];
    }

    $uploadDir = __DIR__ . '/../assets/images/uploads';
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0755, true);
    }

    $fileName = 'turf-' . date('YmdHis') . '-' . bin2hex(random_bytes(4)) . '.' . $allowed[$mime];
    $destPath = $uploadDir . '/' . $fileName;

    if (!move_uploaded_file($file['tmp_name'], $destPath)) {
        return ['ok' => false, 'error' => 'Could not save uploaded image to server.'];
    }

    return ['ok' => true, 'path' => 'assets/images/uploads/' . $fileName];
}
