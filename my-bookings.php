<?php
require_once __DIR__ . '/includes/auth.php';
$user = require_user_login();
$conn = db();
$userId = (int) $user['id'];

// Handle booking cancellation
if ($_SERVER['REQUEST_METHOD'] === 'POST' && ($_POST['action'] ?? '') === 'cancel_booking') {
    if (!verify_csrf()) {
        set_flash('danger', 'Security verification failed.');
    } else {
        $bookingId = (int) ($_POST['booking_id'] ?? 0);
        $conn->begin_transaction();
        try {
            $bStmt = $conn->prepare('SELECT id, booking_code, booking_status, payment_status FROM bookings WHERE id = ? AND user_id = ? FOR UPDATE');
            $bStmt->bind_param('ii', $bookingId, $userId);
            $bStmt->execute();
            $booking = $bStmt->get_result()->fetch_assoc();
            $bStmt->close();

            if (!$booking) {
                throw new RuntimeException('Booking not found.');
            }
            if ($booking['booking_status'] === 'Cancelled') {
                throw new RuntimeException('Booking is already cancelled.');
            }

            $newPayStatus = ($booking['payment_status'] === 'Paid') ? 'Refunded' : 'Failed';

            // Setting active_flag = NULL releases the slot immediately for other players
            $upd = $conn->prepare("UPDATE bookings SET booking_status = 'Cancelled', payment_status = ?, active_flag = NULL WHERE id = ?");
            $upd->bind_param('si', $newPayStatus, $bookingId);
            $upd->execute();
            $upd->close();

            $pUpd = $conn->prepare("UPDATE payments SET payment_status = ?, remarks = CONCAT(COALESCE(remarks, ''), ' [Cancelled by user]') WHERE booking_id = ?");
            $pUpd->bind_param('si', $newPayStatus, $bookingId);
            $pUpd->execute();
            $pUpd->close();

            $conn->commit();
            set_flash('success', "Booking {$booking['booking_code']} cancelled. The time slot is now open for other players.");
        } catch (Throwable $ex) {
            $conn->rollback();
            set_flash('danger', $ex->getMessage());
        }
    }
    header('Location: my-bookings.php');
    exit;
}

$statusFilter = trim((string) ($_GET['status'] ?? ''));
$allowedFilter = ['Pending', 'Confirmed', 'Cancelled'];

$sql = "
    SELECT b.*, t.turf_name, t.location, t.image_path,
           (SELECT p.payment_method FROM payments p WHERE p.booking_id = b.id ORDER BY p.id DESC LIMIT 1) AS payment_method,
           (SELECT p.transaction_ref FROM payments p WHERE p.booking_id = b.id ORDER BY p.id DESC LIMIT 1) AS transaction_ref
    FROM bookings b
    INNER JOIN turfs t ON t.id = b.turf_id
    WHERE b.user_id = ?
";

if (in_array($statusFilter, $allowedFilter, true)) {
    $sql .= " AND b.booking_status = ?";
    $stmt = $conn->prepare($sql . " ORDER BY b.created_at DESC");
    $stmt->bind_param('is', $userId, $statusFilter);
} else {
    $stmt = $conn->prepare($sql . " ORDER BY b.created_at DESC");
    $stmt->bind_param('i', $userId);
}
$stmt->execute();
$bookings = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
$stmt->close();

$pageTitle = 'My Bookings';
$activePage = 'my-bookings';
require_once __DIR__ . '/includes/header.php';
?>

<section class="page-banner">
    <div class="container banner-flex">
        <div>
            <span class="eyebrow">Booking History</span>
            <h1>My Turf Reservations</h1>
            <p>View upcoming matches, complete pending payments, print receipts, or cancel a reservation.</p>
        </div>
        <a href="booking.php" class="btn btn-primary">+ New Turf Booking</a>
    </div>
</section>

<section class="section">
    <div class="container">
        <div class="filter-pills">
            <a href="my-bookings.php" class="pill <?= $statusFilter === '' ? 'active' : '' ?>">All Bookings</a>
            <a href="my-bookings.php?status=Confirmed" class="pill <?= $statusFilter === 'Confirmed' ? 'active' : '' ?>">Confirmed</a>
            <a href="my-bookings.php?status=Pending" class="pill <?= $statusFilter === 'Pending' ? 'active' : '' ?>">Pending</a>
            <a href="my-bookings.php?status=Cancelled" class="pill <?= $statusFilter === 'Cancelled' ? 'active' : '' ?>">Cancelled</a>
        </div>

        <?php if (empty($bookings)): ?>
            <div class="empty-state">
                <h3>No bookings found</h3>
                <p>Ready for a match? Pick an available turf and reserve your slot in seconds.</p>
                <a href="booking.php" class="btn btn-primary">Book a Slot</a>
            </div>
        <?php else: ?>
            <div class="card">
                <div class="table-responsive">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Booking Code</th>
                                <th>Turf Venue</th>
                                <th>Date &amp; Time Slot</th>
                                <th>Amount</th>
                                <th>Payment</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php foreach ($bookings as $b): ?>
                                <tr>
                                    <td>
                                        <strong><?= e($b['booking_code']) ?></strong>
                                        <div class="muted-text"><?= e(format_date_display($b['created_at'])) ?></div>
                                    </td>
                                    <td>
                                        <strong><?= e($b['turf_name']) ?></strong>
                                        <div class="muted-text"><?= e($b['location']) ?></div>
                                    </td>
                                    <td>
                                        <div><?= e(format_date_display($b['booking_date'])) ?></div>
                                        <small class="muted-text"><?= e(format_time_12h($b['start_time'])) ?> - <?= e(format_time_12h($b['end_time'])) ?> (<?= (int) $b['duration_hours'] ?>h)</small>
                                    </td>
                                    <td><strong><?= e(format_currency($b['total_amount'])) ?></strong></td>
                                    <td>
                                        <?= payment_status_badge($b['payment_status']) ?>
                                        <?php if (!empty($b['payment_method'])): ?>
                                            <div class="muted-text"><?= e($b['payment_method']) ?></div>
                                        <?php endif; ?>
                                    </td>
                                    <td><?= booking_status_badge($b['booking_status']) ?></td>
                                    <td class="table-actions">
                                        <?php if ($b['booking_status'] !== 'Cancelled' && $b['payment_status'] !== 'Paid'): ?>
                                            <a href="payment.php?booking_id=<?= (int) $b['id'] ?>" class="btn btn-primary btn-xs">Pay Now</a>
                                        <?php endif; ?>
                                        <a href="booking-confirmation.php?booking_id=<?= (int) $b['id'] ?>" class="btn btn-outline btn-xs">Receipt</a>
                                        <?php if ($b['booking_status'] !== 'Cancelled'): ?>
                                            <form method="POST" action="my-bookings.php" class="inline-form" onsubmit="return confirm('Cancel booking <?= e($b['booking_code']) ?>? This will immediately release the time slot.');">
                                                <?= csrf_field() ?>
                                                <input type="hidden" name="action" value="cancel_booking">
                                                <input type="hidden" name="booking_id" value="<?= (int) $b['id'] ?>">
                                                <button type="submit" class="btn btn-danger-outline btn-xs">Cancel</button>
                                            </form>
                                        <?php endif; ?>
                                    </td>
                                </tr>
                            <?php endforeach; ?>
                        </tbody>
                    </table>
                </div>
            </div>
        <?php endif; ?>
    </div>
</section>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
