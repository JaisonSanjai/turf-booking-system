<?php
define('APP_DEPTH', '../');
require_once __DIR__ . '/../includes/auth.php';
require_admin_login();
$conn = db();

if ($_SERVER['REQUEST_METHOD'] === 'POST' && ($_POST['action'] ?? '') === 'update_payment') {
    if (!verify_csrf()) {
        set_flash('danger', 'Security token error.');
    } else {
        $paymentId = (int) ($_POST['payment_id'] ?? 0);
        $newStatus = (string) ($_POST['payment_status'] ?? '');

        if (in_array($newStatus, ['Paid', 'Pending', 'Failed', 'Refunded'], true)) {
            $conn->begin_transaction();
            try {
                $pStmt = $conn->prepare('SELECT id, booking_id FROM payments WHERE id = ? FOR UPDATE');
                $pStmt->bind_param('i', $paymentId);
                $pStmt->execute();
                $pay = $pStmt->get_result()->fetch_assoc();
                $pStmt->close();

                if (!$pay) {
                    throw new RuntimeException('Payment record not found.');
                }

                $paidAt = $newStatus === 'Paid' ? date('Y-m-d H:i:s') : null;
                $upd = $conn->prepare('UPDATE payments SET payment_status = ?, paid_at = COALESCE(?, paid_at) WHERE id = ?');
                $upd->bind_param('ssi', $newStatus, $paidAt, $paymentId);
                $upd->execute();
                $upd->close();

                $bookingId = (int) $pay['booking_id'];
                if ($newStatus === 'Paid') {
                    $bUpd = $conn->prepare("UPDATE bookings SET payment_status = 'Paid', booking_status = IF(booking_status = 'Pending', 'Confirmed', booking_status) WHERE id = ?");
                    $bUpd->bind_param('i', $bookingId);
                    $bUpd->execute();
                    $bUpd->close();
                } elseif ($newStatus === 'Refunded') {
                    $bUpd = $conn->prepare("UPDATE bookings SET payment_status = 'Refunded', booking_status = 'Cancelled', active_flag = NULL WHERE id = ?");
                    $bUpd->bind_param('i', $bookingId);
                    $bUpd->execute();
                    $bUpd->close();
                } else {
                    $bUpd = $conn->prepare('UPDATE bookings SET payment_status = ? WHERE id = ?');
                    $bUpd->bind_param('si', $newStatus, $bookingId);
                    $bUpd->execute();
                    $bUpd->close();
                }

                $conn->commit();
                set_flash('success', "Payment #{$paymentId} marked as {$newStatus}.");
            } catch (Throwable $ex) {
                $conn->rollback();
                set_flash('danger', $ex->getMessage());
            }
        }
    }
    header('Location: manage-payments.php');
    exit;
}

$methodFilter = trim((string) ($_GET['method'] ?? ''));
$statusFilter = trim((string) ($_GET['status'] ?? ''));

$sql = "
    SELECT p.*, b.booking_code, b.booking_date, b.booking_status, t.turf_name, u.full_name AS customer_name
    FROM payments p
    INNER JOIN bookings b ON b.id = p.booking_id
    INNER JOIN turfs t ON t.id = b.turf_id
    INNER JOIN users u ON u.id = p.user_id
    WHERE 1=1
";
$types = '';
$params = [];

if (in_array($methodFilter, ['UPI', 'Cash', 'Online Simulation'], true)) {
    $sql .= " AND p.payment_method = ?";
    $types .= 's';
    $params[] = $methodFilter;
}
if (in_array($statusFilter, ['Paid', 'Pending', 'Failed', 'Refunded'], true)) {
    $sql .= " AND p.payment_status = ?";
    $types .= 's';
    $params[] = $statusFilter;
}
$sql .= " ORDER BY p.created_at DESC";

$stmt = $conn->prepare($sql);
if ($types !== '') {
    $stmt->bind_param($types, ...$params);
}
$stmt->execute();
$payments = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
$stmt->close();

$totals = $conn->query("
    SELECT
        COALESCE(SUM(CASE WHEN payment_status = 'Paid' THEN amount ELSE 0 END), 0) AS paid_total,
        COALESCE(SUM(CASE WHEN payment_status = 'Pending' THEN amount ELSE 0 END), 0) AS pending_total,
        COALESCE(SUM(CASE WHEN payment_status = 'Refunded' THEN amount ELSE 0 END), 0) AS refunded_total
    FROM payments
")->fetch_assoc();

$pageTitle = 'Manage Payments';
$adminPage = 'payments';
require_once __DIR__ . '/../includes/admin-header.php';
?>

<div class="kpi-grid" style="margin-bottom: 20px;">
    <div class="kpi-card kpi-success">
        <span class="kpi-label">Collected (Paid)</span>
        <strong class="kpi-value"><?= e(format_currency($totals['paid_total'])) ?></strong>
    </div>
    <div class="kpi-card kpi-warning">
        <span class="kpi-label">Pending (Cash / Unpaid)</span>
        <strong class="kpi-value"><?= e(format_currency($totals['pending_total'])) ?></strong>
    </div>
    <div class="kpi-card kpi-info">
        <span class="kpi-label">Refunded</span>
        <strong class="kpi-value"><?= e(format_currency($totals['refunded_total'])) ?></strong>
    </div>
</div>

<div class="card" style="margin-bottom: 20px;">
    <form method="GET" action="manage-payments.php" class="filter-grid">
        <div class="form-group">
            <label for="pm_method">Payment Method</label>
            <select id="pm_method" name="method" class="form-control">
                <option value="">All Methods</option>
                <option value="UPI" <?= $methodFilter === 'UPI' ? 'selected' : '' ?>>UPI</option>
                <option value="Online Simulation" <?= $methodFilter === 'Online Simulation' ? 'selected' : '' ?>>Online Simulation</option>
                <option value="Cash" <?= $methodFilter === 'Cash' ? 'selected' : '' ?>>Cash</option>
            </select>
        </div>
        <div class="form-group">
            <label for="pm_status">Payment Status</label>
            <select id="pm_status" name="status" class="form-control">
                <option value="">All Statuses</option>
                <option value="Paid" <?= $statusFilter === 'Paid' ? 'selected' : '' ?>>Paid</option>
                <option value="Pending" <?= $statusFilter === 'Pending' ? 'selected' : '' ?>>Pending</option>
                <option value="Failed" <?= $statusFilter === 'Failed' ? 'selected' : '' ?>>Failed</option>
                <option value="Refunded" <?= $statusFilter === 'Refunded' ? 'selected' : '' ?>>Refunded</option>
            </select>
        </div>
        <div class="filter-actions">
            <button type="submit" class="btn btn-primary">Filter</button>
            <a href="manage-payments.php" class="btn btn-outline">Reset</a>
        </div>
    </form>
</div>

<div class="card">
    <h2>Payment Transactions (<?= count($payments) ?>)</h2>
    <?php if (empty($payments)): ?>
        <div class="empty-state-compact"><p>No payment records found.</p></div>
    <?php else: ?>
        <div class="table-responsive">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Txn Reference</th>
                        <th>Booking &amp; Turf</th>
                        <th>Customer</th>
                        <th>Method</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Admin Action</th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($payments as $p): ?>
                        <tr>
                            <td>
                                <strong><?= e($p['transaction_ref']) ?></strong>
                                <div class="muted-text"><?= e(format_datetime_display($p['paid_at'] ?: $p['created_at'])) ?></div>
                            </td>
                            <td>
                                <div><?= e($p['booking_code']) ?> &bull; <?= e($p['turf_name']) ?></div>
                                <small class="muted-text"><?= e(format_date_display($p['booking_date'])) ?></small>
                            </td>
                            <td><?= e($p['customer_name']) ?></td>
                            <td>
                                <div><?= e($p['payment_method']) ?></div>
                                <?php if (!empty($p['upi_id'])): ?>
                                    <small class="muted-text"><?= e($p['upi_id']) ?></small>
                                <?php endif; ?>
                            </td>
                            <td><strong><?= e(format_currency($p['amount'])) ?></strong></td>
                            <td><?= payment_status_badge($p['payment_status']) ?></td>
                            <td class="table-actions">
                                <?php if ($p['payment_status'] !== 'Paid'): ?>
                                    <form method="POST" action="manage-payments.php" class="inline-form">
                                        <?= csrf_field() ?>
                                        <input type="hidden" name="action" value="update_payment">
                                        <input type="hidden" name="payment_id" value="<?= (int) $p['id'] ?>">
                                        <input type="hidden" name="payment_status" value="Paid">
                                        <button type="submit" class="btn btn-primary btn-xs">Mark Paid</button>
                                    </form>
                                <?php endif; ?>
                                <?php if ($p['payment_status'] === 'Paid'): ?>
                                    <form method="POST" action="manage-payments.php" class="inline-form" onsubmit="return confirm('Issue simulated refund and cancel linked booking?');">
                                        <?= csrf_field() ?>
                                        <input type="hidden" name="action" value="update_payment">
                                        <input type="hidden" name="payment_id" value="<?= (int) $p['id'] ?>">
                                        <input type="hidden" name="payment_status" value="Refunded">
                                        <button type="submit" class="btn btn-danger-outline btn-xs">Refund</button>
                                    </form>
                                <?php endif; ?>
                            </td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    <?php endif; ?>
</div>

<?php require_once __DIR__ . '/../includes/admin-footer.php'; ?>
