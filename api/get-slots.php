<?php
/**
 * Real-Time Slot Availability JSON Endpoint
 * GET ?turf_id=1&date=2026-12-20&duration=1
 */

define('APP_DEPTH', '../');
require_once __DIR__ . '/../includes/auth.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

$turfId = isset($_GET['turf_id']) ? (int) $_GET['turf_id'] : 0;
$date = trim((string) ($_GET['date'] ?? date('Y-m-d')));
$duration = isset($_GET['duration']) ? (int) $_GET['duration'] : 1;

if ($turfId <= 0) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Please select a valid turf.']);
    exit;
}

if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) || strtotime($date) === false) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Invalid booking date format.']);
    exit;
}

if ($date < date('Y-m-d')) {
    echo json_encode([
        'ok' => true,
        'past_date' => true,
        'maintenance' => false,
        'turf' => null,
        'slots' => [],
        'message' => 'Past dates cannot be booked. Please select today or an upcoming date.',
    ]);
    exit;
}

$conn = db();
$data = get_real_time_slots($conn, $turfId, $date, $duration);

if (!$data['turf']) {
    http_response_code(404);
    echo json_encode(['ok' => false, 'error' => 'Selected turf was not found.']);
    exit;
}

$pricePerHour = (float) $data['turf']['price_per_hour'];
$durationClamped = max(1, min(4, $duration));

echo json_encode([
    'ok' => true,
    'past_date' => false,
    'maintenance' => $data['maintenance'],
    'turf' => [
        'id' => (int) $data['turf']['id'],
        'turf_name' => $data['turf']['turf_name'],
        'price_per_hour' => $pricePerHour,
        'status' => $data['turf']['status'],
    ],
    'date' => $date,
    'duration' => $durationClamped,
    'total_amount' => $pricePerHour * $durationClamped,
    'slots' => $data['slots'],
]);
