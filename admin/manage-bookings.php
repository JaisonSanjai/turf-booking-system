<?php
define('APP_DEPTH', '../');
require_once __DIR__ . '/../includes/auth.php';
require_admin_login();
$conn = db();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!verify_csrf()) {
        set_flash('danger', 'Security token error.');
    } else {
        $action = (string) ($_POST['action'] ?? '');
        $bookingId = (int) ($_POST['booking_id'] ?? 0);

        $conn->begin_transaction();
        try {
            $bStmt = $conn->prepare('SELECT id, booking_code, turf_id, booking_date, start_time, end_time, booking_status, payment_status FROM bookings WHERE id = ? FOR UPDATE');
            $bStmt->bind_param('i', $bookingId);
            $bStmt->execute();
            $booking = $bStmt->get_result()->fetch_assoc();
            $bStmt->close();

            if (!$booking) {
                throw new RuntimeException('Booking not found.');
            }

            if ($action === 'confirm_booking') {
                if ($booking['booking_status'] === 'Cancelled') {
                    throw new RuntimeException('Cancelled bookings cannot be re-confirmed.');
                }
                $upd = $conn->prepare("UPDATE bookings SET booking_status = 'Confirmed', active_flag = 1 WHERE id = ?");
                $upd->bind_param('i', $bookingId);
                $upd->execute();
                $upd->close();
                set_flash('success', "Booking {$booking['booking_code']} confirmed.");
            } elseif ($action === 'cancel_booking') {
                $newPay = $booking['payment_status'] === 'Paid' ? 'Refunded' : 'Failed';
                $upd = $conn->prepare("UPDATE bookings SET booking_status = 'Cancelled', payment_status = ?, active_flag = NULL WHERE id = ?");
                $upd->bind_param('si', $newPay, $bookingId);
                $upd->execute();
                $upd->close();

                $pUpd = $conn->prepare("UPDATE payments SET payment_status = ?, remarks = CONCAT(COALESCE(remarks, ''), ' [Cancelled by admin]') WHERE booking_id = ?");
                $pUpd->bind_param('si', $newPay, $bookingId);
                $pUpd->execute();
                $pUpd->close();
                set_flash('success', "Booking {$booking['booking_code']} cancelled and time slot freed.");
            }
            $conn->commit();
        } catch (Throwable $ex) {
            $conn->rollback();
            set_flash('danger', $ex->getMessage());
        }
    }
    header('Location: manage-bookings.php');
    exit;
}

$statusFilter = trim((string) ($_GET['status'] ?? ''));
$search = trim((string) ($_GET['q'] ?? ''));
$dateFilter = trim((string) ($_GET['date'] ?? ''));

$sql = "
    SELECT b.*, t.turf_name, u.full_name AS user_name,
           (SELECT p.payment_method FROM payments p WHERE p.booking_id = b.id ORDER BY p.id DESC LIMIT 1) AS payment_method
    FROM bookings b
    INNER JOIN turfs t ON t.id = b.turf_id
    INNER JOIN users u ON u.id = b.user_id
    WHERE 1=1
";
$types = '';
$params = [];

if (in_array($statusFilter, ['Pending', 'Confirmed', 'Cancelled'], true)) {
    $sql .= " AND b.booking_status = ?";
    $types .= 's';
    $params[] = $statusFilter;
}
if ($dateFilter !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $dateFilter)) {
    $sql .= " AND b.booking_date = ?";
    $types .= 's';
    $params[] = $dateFilter;
}
if ($search !== '') {
    $sql .= " AND (b.booking_code LIKE ? OR b.customer_name LIKE ? OR b.customer_phone LIKE ? OR t.turf_name LIKE ?)";
    $like = '%' . $search . '%';
    $types .= 'ssss';
    array_push($params, $like, $like, $like, $like);
}
$sql .= " ORDER BY b.created_at DESC";

$stmt = $conn->prepare($sql);
if ($types !== '') {
    $stmt->bind_param($types, ...$params);
}
$stmt->execute();
$bookings = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
$stmt->close();

$pageTitle = 'Manage Bookings';
$adminPage = 'bookings';
require_once __DIR__ . '/../includes/admin-header.php';
?>

<div class="card" style="margin-bottom: 20px;">
    <form method="GET" action="manage-bookings.php" class="filter-grid">
        <div class="form-group">
            <label for="bk_search">Search Code / Customer / Turf</label>
            <input type="text" id="bk_search" name="q" class="form-control" value="<?= e($search) ?>" placeholder="TBS-..., player name, turf...">
        </div>
        <div class="form-group">
            <label for="bk_status">Booking Status</label>
            <select id="bk_status" name="status" class="form-control">
                <option value="">All Statuses</option>
                <option value="Pending" <?= $statusFilter === 'Pending' ? 'selected' : '' ?>>Pending</option>
                <option value="Confirmed" <?= $statusFilter === 'Confirmed' ? 'selected' : '' ?>>Confirmed</option>
                <option value="Cancelled" <?= $statusFilter === 'Cancelled' ? 'selected' : '' ?>>Cancelled</option>
            </select>
        </div>
        <div class="form-group">
            <label for="bk_date">Booking Date</label>
            <input type="date" id="bk_date" name="date" class="form-control" value="<?= e($dateFilter) ?>">
        </div>
        <div class="filter-actions">
            <button type="submit" class="btn btn-primary">Filter</button>
            <a href="manage-bookings.php" class="btn btn-outline">Reset</a>
        </div>
    </form>
</div>

<div class="card">
    <div class="card-header-inline">
        <h2>All Turf Bookings (<?= count($bookings) ?>)</h2>
    </div>

    <?php if (empty($bookings)): ?>
        <div class="empty-state-compact"><p>No matching bookings found.</p></div>
    <?php else: ?>
        <div class="table-responsive">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Code</th>
                        <th>Customer</th>
                        <th>Turf &amp; Slot</th>
                        <th>Amount</th>
                        <th>Payment</th>
                        <th>Booking</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($bookings as $b): ?>
                        <tr>
                            <td><strong><?= e($b['booking_code']) ?></strong></td>
                            <td>
                                <div><?= e($b['customer_name']) ?></div>
                                <small class="muted-text"><?= e($b['customer_phone']) ?></small>
                            </td>
                            <td>
                                <div><?= e($b['turf_name']) ?></div>
                                <small class="muted-text"><?= e(format_date_display($b['booking_date'])) ?> &bull; <?= e(format_time_12h($b['start_time'])) ?> - <?= e(format_time_12h($b['end_time'])) ?></small>
                            </td>
                            <td><strong><?= e(format_currency($b['total_amount'])) ?></strong></td>
                            <td>
                                <?= payment_status_badge($b['payment_status']) ?>
                                <div class="muted-text"><?= e($b['payment_method'] ?? 'Not Selected') ?></div>
                            </td>
                            <td><?= booking_status_badge($b['booking_status']) ?></td>
                            <td class="table-actions">
                                <?php if ($b['booking_status'] === 'Pending'): ?>
                                    <form method="POST" action="manage-bookings.php" class="inline-form">
                                        <?= csrf_field() ?>
                                        <input type="hidden" name="action" value="confirm_booking">
                                        <input type="hidden" name="booking_id" value="<?= (int) $b['id'] ?>">
                                        <button type="submit" class="btn btn-primary btn-xs">Confirm</button>
                                    </form>
                                <?php endif; ?>
                                <?php if ($b['booking_status'] !== 'Cancelled'): ?>
                                    <form method="POST" action="manage-bookings.php" class="inline-form" onsubmit="return confirm('Cancel booking <?= e($b['booking_code']) ?>?');">
                                        <?= csrf_field() ?>
                                        <input type="hidden" name="action" value="cancel_booking">
                                        <input type="hidden" name="booking_id" value="<?= (int) $b['id'] ?>">
                                        <button type="submit" class="btn btn-danger-outline btn-xs">Cancel</button>
                                    </form>
                                <?php endif; ?>
                                <a href="../booking-confirmation.php?booking_id=<?= (int) $b['id'] ?>&admin_view=1" class="btn btn-outline btn-xs">Receipt</a>
                            </td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    <?php endif; ?>
</div>

<?php require_once __DIR__ . '/../includes/admin-footer.php'; ?>
