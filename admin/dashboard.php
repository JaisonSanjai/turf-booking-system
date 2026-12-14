<?php
$pageTitle = 'Admin Dashboard';
$adminPage = 'dashboard';
require_once __DIR__ . '/../includes/admin-header.php';

$conn = db();

// All 7 required KPI metrics
$kpiSql = "
    SELECT
        (SELECT COUNT(*) FROM users) AS total_users,
        (SELECT COUNT(*) FROM turfs) AS total_turfs,
        (SELECT COUNT(*) FROM bookings) AS total_bookings,
        (SELECT COUNT(*) FROM bookings WHERE booking_date = CURDATE()) AS todays_bookings,
        (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE payment_status = 'Paid') AS total_revenue,
        (SELECT COUNT(*) FROM bookings WHERE booking_status = 'Pending') AS pending_bookings,
        (SELECT COUNT(*) FROM bookings WHERE booking_status = 'Confirmed') AS confirmed_bookings
";
$kpis = $conn->query($kpiSql)->fetch_assoc();

// Today's bookings list
$todayStmt = $conn->query("
    SELECT b.*, t.turf_name, u.full_name AS user_name
    FROM bookings b
    INNER JOIN turfs t ON t.id = b.turf_id
    INNER JOIN users u ON u.id = b.user_id
    WHERE b.booking_date = CURDATE()
    ORDER BY b.start_time ASC
");
$todaysList = $todayStmt->fetch_all(MYSQLI_ASSOC);

// Latest bookings across all dates
$recentRes = $conn->query("
    SELECT b.*, t.turf_name
    FROM bookings b
    INNER JOIN turfs t ON t.id = b.turf_id
    ORDER BY b.created_at DESC
    LIMIT 8
");
$recentBookings = $recentRes->fetch_all(MYSQLI_ASSOC);
?>

<div class="kpi-grid kpi-grid-admin">
    <div class="kpi-card">
        <span class="kpi-label">Total Registered Users</span>
        <strong class="kpi-value"><?= (int) $kpis['total_users'] ?></strong>
    </div>
    <div class="kpi-card">
        <span class="kpi-label">Total Turfs</span>
        <strong class="kpi-value"><?= (int) $kpis['total_turfs'] ?></strong>
    </div>
    <div class="kpi-card">
        <span class="kpi-label">Total Bookings</span>
        <strong class="kpi-value"><?= (int) $kpis['total_bookings'] ?></strong>
    </div>
    <div class="kpi-card kpi-info">
        <span class="kpi-label">Today's Bookings</span>
        <strong class="kpi-value"><?= (int) $kpis['todays_bookings'] ?></strong>
    </div>
    <div class="kpi-card kpi-success">
        <span class="kpi-label">Total Revenue</span>
        <strong class="kpi-value"><?= e(format_currency($kpis['total_revenue'])) ?></strong>
    </div>
    <div class="kpi-card kpi-warning">
        <span class="kpi-label">Pending Bookings</span>
        <strong class="kpi-value"><?= (int) $kpis['pending_bookings'] ?></strong>
    </div>
    <div class="kpi-card kpi-success">
        <span class="kpi-label">Confirmed Bookings</span>
        <strong class="kpi-value"><?= (int) $kpis['confirmed_bookings'] ?></strong>
    </div>
</div>

<div class="admin-quick-bar">
    <a href="manage-turfs.php" class="btn btn-primary btn-sm">+ Add New Turf</a>
    <a href="manage-slots.php" class="btn btn-outline btn-sm">Configure Slots</a>
    <a href="manage-bookings.php?status=Pending" class="btn btn-outline btn-sm">Review Pending (<?= (int) $kpis['pending_bookings'] ?>)</a>
    <a href="manage-payments.php" class="btn btn-outline btn-sm">Manage Payments</a>
    <a href="reports.php" class="btn btn-outline btn-sm">Generate Reports</a>
</div>

<div class="admin-grid-2">
    <div class="card">
        <div class="card-header-inline">
            <h2>Today's Match Schedule (<?= e(format_date_display(date('Y-m-d'))) ?>)</h2>
            <a href="manage-bookings.php" class="btn btn-ghost btn-sm">All Bookings &rarr;</a>
        </div>
        <?php if (empty($todaysList)): ?>
            <div class="empty-state-compact">
                <p>No matches scheduled for today yet.</p>
            </div>
        <?php else: ?>
            <div class="table-responsive">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Code</th>
                            <th>Turf &amp; Time</th>
                            <th>Customer</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        <?php foreach ($todaysList as $tb): ?>
                            <tr>
                                <td><strong><?= e($tb['booking_code']) ?></strong></td>
                                <td>
                                    <div><?= e($tb['turf_name']) ?></div>
                                    <small class="muted-text"><?= e(format_time_12h($tb['start_time'])) ?> - <?= e(format_time_12h($tb['end_time'])) ?></small>
                                </td>
                                <td>
                                    <div><?= e($tb['customer_name']) ?></div>
                                    <small class="muted-text"><?= e($tb['customer_phone']) ?></small>
                                </td>
                                <td><?= booking_status_badge($tb['booking_status']) ?></td>
                            </tr>
                        <?php endforeach; ?>
                    </tbody>
                </table>
            </div>
        <?php endif; ?>
    </div>

    <div class="card">
        <div class="card-header-inline">
            <h2>Recent Booking Activity</h2>
            <a href="reports.php" class="btn btn-ghost btn-sm">View Reports &rarr;</a>
        </div>
        <?php if (empty($recentBookings)): ?>
            <div class="empty-state-compact">
                <p>No bookings recorded yet.</p>
            </div>
        <?php else: ?>
            <div class="table-responsive">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Code</th>
                            <th>Turf &amp; Date</th>
                            <th>Amount</th>
                            <th>Payment</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        <?php foreach ($recentBookings as $rb): ?>
                            <tr>
                                <td><strong><?= e($rb['booking_code']) ?></strong></td>
                                <td>
                                    <div><?= e($rb['turf_name']) ?></div>
                                    <small class="muted-text"><?= e(format_date_display($rb['booking_date'])) ?> &bull; <?= e(format_time_12h($rb['start_time'])) ?></small>
                                </td>
                                <td><?= e(format_currency($rb['total_amount'])) ?></td>
                                <td><?= payment_status_badge($rb['payment_status']) ?></td>
                                <td><?= booking_status_badge($rb['booking_status']) ?></td>
                            </tr>
                        <?php endforeach; ?>
                    </tbody>
                </table>
            </div>
        <?php endif; ?>
    </div>
</div>

<?php require_once __DIR__ . '/../includes/admin-footer.php'; ?>
