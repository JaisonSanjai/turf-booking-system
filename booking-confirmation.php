<?php
require_once __DIR__ . '/includes/auth.php';
$conn = db();

$bookingId = isset($_GET['booking_id']) ? (int) $_GET['booking_id'] : 0;
$isAdminViewer = is_admin_logged_in();
$user = current_user();

if (!$user && !$isAdminViewer) {
    $user = require_user_login();
}

if ($isAdminViewer && isset($_GET['admin_view'])) {
    $stmt = $conn->prepare("
        SELECT b.*, t.turf_name, t.location, t.address, t.sport_type, s.slot_label
        FROM bookings b
        INNER JOIN turfs t ON t.id = b.turf_id
        INNER JOIN turf_slots s ON s.id = b.slot_id
        WHERE b.id = ?
        LIMIT 1
    ");
    $stmt->bind_param('i', $bookingId);
} else {
    if (!$user) {
        $user = require_user_login();
    }
    $stmt = $conn->prepare("
        SELECT b.*, t.turf_name, t.location, t.address, t.sport_type, s.slot_label
        FROM bookings b
        INNER JOIN turfs t ON t.id = b.turf_id
        INNER JOIN turf_slots s ON s.id = b.slot_id
        WHERE b.id = ? AND b.user_id = ?
        LIMIT 1
    ");
    $uid = (int) $user['id'];
    $stmt->bind_param('ii', $bookingId, $uid);
}

$stmt->execute();
$booking = $stmt->get_result()->fetch_assoc();
$stmt->close();

if (!$booking) {
    set_flash('warning', 'Booking receipt could not be found.');
    header('Location: ' . ($isAdminViewer ? 'admin/manage-bookings.php' : 'my-bookings.php'));
    exit;
}

// Fetch latest payment record for this booking
$pStmt = $conn->prepare('SELECT * FROM payments WHERE booking_id = ? ORDER BY id DESC LIMIT 1');
$pStmt->bind_param('i', $bookingId);
$pStmt->execute();
$payment = $pStmt->get_result()->fetch_assoc();
$pStmt->close();

$pageTitle = 'Booking Confirmation Receipt';
$activePage = 'my-bookings';
require_once __DIR__ . '/includes/header.php';
?>

<section class="page-banner no-print">
    <div class="container banner-flex">
        <div>
            <span class="eyebrow">Booking Receipt</span>
            <h1>Confirmation #<?= e($booking['booking_code']) ?></h1>
            <p>Keep this receipt handy when arriving at the turf venue.</p>
        </div>
        <div class="banner-actions">
            <button type="button" onclick="window.print()" class="btn btn-primary">Print Receipt</button>
            <?php if ($booking['booking_status'] !== 'Cancelled' && $booking['payment_status'] !== 'Paid'): ?>
                <a href="payment.php?booking_id=<?= (int) $booking['id'] ?>" class="btn btn-outline">Complete Payment</a>
            <?php endif; ?>
            <a href="<?= $isAdminViewer && isset($_GET['admin_view']) ? 'admin/manage-bookings.php' : 'my-bookings.php' ?>" class="btn btn-outline">Back to Bookings</a>
        </div>
    </div>
</section>

<section class="section">
    <div class="container">
        <div class="card receipt-card">
            <div class="receipt-header">
                <div>
                    <div class="brand-text">
                        <strong>TurfArena &mdash; Turf Booking System</strong>
                        <small>Official Digital Slot Confirmation Receipt</small>
                    </div>
                </div>
                <div class="receipt-badges">
                    <div>Booking: <?= booking_status_badge($booking['booking_status']) ?></div>
                    <div>Payment: <?= payment_status_badge($booking['payment_status']) ?></div>
                </div>
            </div>

            <div class="receipt-meta-grid">
                <div class="receipt-box">
                    <span class="spec-label">Booking Reference</span>
                    <strong><?= e($booking['booking_code']) ?></strong>
                    <small>Booked on <?= e(format_datetime_display($booking['created_at'])) ?></small>
                </div>
                <div class="receipt-box">
                    <span class="spec-label">Customer Details</span>
                    <strong><?= e($booking['customer_name']) ?></strong>
                    <small><?= e($booking['customer_phone']) ?> &bull; <?= e($booking['customer_email']) ?></small>
                    <?php if (!empty($booking['team_name'])): ?>
                        <small>Team: <?= e($booking['team_name']) ?></small>
                    <?php endif; ?>
                </div>
                <div class="receipt-box">
                    <span class="spec-label">Payment Transaction</span>
                    <strong><?= $payment ? e($payment['transaction_ref']) : 'Not Initiated' ?></strong>
                    <small>Method: <?= $payment ? e($payment['payment_method']) : 'Pending' ?></small>
                    <?php if ($payment && !empty($payment['upi_id'])): ?>
                        <small>UPI ID: <?= e($payment['upi_id']) ?></small>
                    <?php endif; ?>
                </div>
            </div>

            <div class="table-responsive" style="margin-top: 24px;">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Turf Venue</th>
                            <th>Match Date</th>
                            <th>Time Slot</th>
                            <th>Duration</th>
                            <th>Rate / Hr</th>
                            <th>Total Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>
                                <strong><?= e($booking['turf_name']) ?></strong>
                                <div class="muted-text"><?= e($booking['address']) ?></div>
                            </td>
                            <td><?= e(format_date_display($booking['booking_date'])) ?></td>
                            <td><?= e(format_time_12h($booking['start_time'])) ?> - <?= e(format_time_12h($booking['end_time'])) ?></td>
                            <td><?= (int) $booking['duration_hours'] ?> Hour<?= (int) $booking['duration_hours'] > 1 ? 's' : '' ?></td>
                            <td><?= e(format_currency($booking['price_per_hour'])) ?></td>
                            <td><strong><?= e(format_currency($booking['total_amount'])) ?></strong></td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <?php if (!empty($booking['notes'])): ?>
                <div class="receipt-notes">
                    <strong>Match Notes:</strong> <?= e($booking['notes']) ?>
                </div>
            <?php endif; ?>

            <div class="receipt-footer">
                <p>Note: Please report at the venue 10 minutes prior to your scheduled slot. Simulated academic payment gateway receipt.</p>
                <div class="no-print btn-row">
                    <button type="button" onclick="window.print()" class="btn btn-primary btn-sm">Print / Save PDF</button>
                    <a href="booking.php" class="btn btn-outline btn-sm">Book Another Slot</a>
                </div>
            </div>
        </div>
    </div>
</section>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
