<?php
define('APP_DEPTH', '../');
require_once __DIR__ . '/../includes/auth.php';
require_admin_login();
$conn = db();

$fromDate = trim((string) ($_GET['from'] ?? date('Y-m-01')));
$toDate = trim((string) ($_GET['to'] ?? date('Y-m-d', strtotime('+30 days'))));
if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $fromDate) || strtotime($fromDate) === false) {
    $fromDate = date('Y-m-01');
}
if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $toDate) || strtotime($toDate) === false) {
    $toDate = date('Y-m-d', strtotime('+30 days'));
}
if ($fromDate > $toDate) {
    [$fromDate, $toDate] = [$toDate, $fromDate];
}
$turfFilter = isset($_GET['turf_id']) ? (int) $_GET['turf_id'] : 0;
$statusFilter = trim((string) ($_GET['status'] ?? ''));

$turfs = $conn->query('SELECT id, turf_name FROM turfs ORDER BY turf_name ASC')->fetch_all(MYSQLI_ASSOC);

$sql = "
    SELECT b.booking_code, b.booking_date, b.start_time, b.end_time, b.duration_hours,
           b.customer_name, b.customer_phone, b.total_amount, b.booking_status, b.payment_status,
           t.turf_name,
           (SELECT p.payment_method FROM payments p WHERE p.booking_id = b.id ORDER BY p.id DESC LIMIT 1) AS payment_method,
           (SELECT p.transaction_ref FROM payments p WHERE p.booking_id = b.id ORDER BY p.id DESC LIMIT 1) AS transaction_ref
    FROM bookings b
    INNER JOIN turfs t ON t.id = b.turf_id
    WHERE b.booking_date BETWEEN ? AND ?
";
$types = 'ss';
$params = [$fromDate, $toDate];

if ($turfFilter > 0) {
    $sql .= " AND b.turf_id = ?";
    $types .= 'i';
    $params[] = $turfFilter;
}
if (in_array($statusFilter, ['Pending', 'Confirmed', 'Cancelled'], true)) {
    $sql .= " AND b.booking_status = ?";
    $types .= 's';
    $params[] = $statusFilter;
}
$sql .= " ORDER BY b.booking_date DESC, b.start_time ASC";

$stmt = $conn->prepare($sql);
$stmt->bind_param($types, ...$params);
$stmt->execute();
$rows = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
$stmt->close();

// CSV Export
if (isset($_GET['export']) && $_GET['export'] === 'csv') {
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="turf-bookings-report-' . date('Ymd') . '.csv"');
    $out = fopen('php://output', 'w');
    fputcsv($out, ['Booking Code', 'Turf Name', 'Date', 'Start Time', 'End Time', 'Hours', 'Customer Name', 'Phone', 'Amount', 'Booking Status', 'Payment Status', 'Method', 'Transaction Ref']);
    foreach ($rows as $r) {
        fputcsv($out, [
            $r['booking_code'],
            $r['turf_name'],
            $r['booking_date'],
            $r['start_time'],
            $r['end_time'],
            $r['duration_hours'],
            $r['customer_name'],
            $r['customer_phone'],
            $r['total_amount'],
            $r['booking_status'],
            $r['payment_status'],
            $r['payment_method'] ?? '-',
            $r['transaction_ref'] ?? '-',
        ]);
    }
    fclose($out);
    exit;
}

// Compute summary and turf breakdown
$summary = ['total' => count($rows), 'confirmed' => 0, 'pending' => 0, 'cancelled' => 0, 'revenue' => 0.0];
$byTurf = [];
foreach ($rows as $r) {
    if ($r['booking_status'] === 'Confirmed') {
        $summary['confirmed']++;
    } elseif ($r['booking_status'] === 'Pending') {
        $summary['pending']++;
    } else {
        $summary['cancelled']++;
    }
    if ($r['payment_status'] === 'Paid') {
        $summary['revenue'] += (float) $r['total_amount'];
    }

    $tName = $r['turf_name'];
    if (!isset($byTurf[$tName])) {
        $byTurf[$tName] = ['count' => 0, 'hours' => 0, 'revenue' => 0.0];
    }
    $byTurf[$tName]['count']++;
    if ($r['booking_status'] !== 'Cancelled') {
        $byTurf[$tName]['hours'] += (int) $r['duration_hours'];
    }
    if ($r['payment_status'] === 'Paid') {
        $byTurf[$tName]['revenue'] += (float) $r['total_amount'];
    }
}

$pageTitle = 'Booking & Revenue Reports';
$adminPage = 'reports';
require_once __DIR__ . '/../includes/admin-header.php';
?>

<div class="card no-print" style="margin-bottom: 20px;">
    <form method="GET" action="reports.php" class="filter-grid">
        <div class="form-group">
            <label for="from_date">From Date</label>
            <input type="date" id="from_date" name="from" class="form-control" value="<?= e($fromDate) ?>" required>
        </div>
        <div class="form-group">
            <label for="to_date">To Date</label>
            <input type="date" id="to_date" name="to" class="form-control" value="<?= e($toDate) ?>" required>
        </div>
        <div class="form-group">
            <label for="rep_turf">Turf</label>
            <select id="rep_turf" name="turf_id" class="form-control">
                <option value="0">All Turfs</option>
                <?php foreach ($turfs as $t): ?>
                    <option value="<?= (int) $t['id'] ?>" <?= $turfFilter === (int) $t['id'] ? 'selected' : '' ?>>
                        <?= e($t['turf_name']) ?>
                    </option>
                <?php endforeach; ?>
            </select>
        </div>
        <div class="form-group">
            <label for="rep_status">Status</label>
            <select id="rep_status" name="status" class="form-control">
                <option value="">All</option>
                <option value="Confirmed" <?= $statusFilter === 'Confirmed' ? 'selected' : '' ?>>Confirmed</option>
                <option value="Pending" <?= $statusFilter === 'Pending' ? 'selected' : '' ?>>Pending</option>
                <option value="Cancelled" <?= $statusFilter === 'Cancelled' ? 'selected' : '' ?>>Cancelled</option>
            </select>
        </div>
        <div class="filter-actions">
            <button type="submit" class="btn btn-primary">Generate Report</button>
            <a href="reports.php?from=<?= e($fromDate) ?>&to=<?= e($toDate) ?>&turf_id=<?= (int) $turfFilter ?>&status=<?= e($statusFilter) ?>&export=csv" class="btn btn-outline">Export CSV</a>
            <button type="button" onclick="window.print()" class="btn btn-outline">Print</button>
        </div>
    </form>
</div>

<div class="kpi-grid" style="margin-bottom: 20px;">
    <div class="kpi-card">
        <span class="kpi-label">Bookings in Range</span>
        <strong class="kpi-value"><?= (int) $summary['total'] ?></strong>
    </div>
    <div class="kpi-card kpi-success">
        <span class="kpi-label">Confirmed</span>
        <strong class="kpi-value"><?= (int) $summary['confirmed'] ?></strong>
    </div>
    <div class="kpi-card kpi-warning">
        <span class="kpi-label">Pending / Cancelled</span>
        <strong class="kpi-value"><?= (int) $summary['pending'] ?> / <?= (int) $summary['cancelled'] ?></strong>
    </div>
    <div class="kpi-card kpi-success">
        <span class="kpi-label">Paid Revenue</span>
        <strong class="kpi-value"><?= e(format_currency($summary['revenue'])) ?></strong>
    </div>
</div>

<?php if (!empty($byTurf)): ?>
<div class="card" style="margin-bottom: 20px;">
    <h2>Turf-Wise Breakdown</h2>
    <div class="table-responsive">
        <table class="data-table">
            <thead>
                <tr>
                    <th>Turf Name</th>
                    <th>Total Bookings</th>
                    <th>Active Hours Booked</th>
                    <th>Collected Revenue</th>
                </tr>
            </thead>
            <tbody>
                <?php foreach ($byTurf as $tName => $agg): ?>
                    <tr>
                        <td><strong><?= e($tName) ?></strong></td>
                        <td><?= (int) $agg['count'] ?></td>
                        <td><?= (int) $agg['hours'] ?> hrs</td>
                        <td><strong><?= e(format_currency($agg['revenue'])) ?></strong></td>
                    </tr>
                <?php endforeach; ?>
            </tbody>
        </table>
    </div>
</div>
<?php endif; ?>

<div class="card">
    <h2>Detailed Booking Report (<?= e(format_date_display($fromDate)) ?> to <?= e(format_date_display($toDate)) ?>)</h2>
    <?php if (empty($rows)): ?>
        <div class="empty-state-compact"><p>No booking records match the selected date range and filters.</p></div>
    <?php else: ?>
        <div class="table-responsive">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Code</th>
                        <th>Turf</th>
                        <th>Date &amp; Slot</th>
                        <th>Customer</th>
                        <th>Method</th>
                        <th>Amount</th>
                        <th>Booking</th>
                        <th>Payment</th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($rows as $r): ?>
                        <tr>
                            <td><strong><?= e($r['booking_code']) ?></strong></td>
                            <td><?= e($r['turf_name']) ?></td>
                            <td><?= e(format_date_display($r['booking_date'])) ?> (<?= e(format_time_12h($r['start_time'])) ?> - <?= e(format_time_12h($r['end_time'])) ?>)</td>
                            <td><?= e($r['customer_name']) ?> (<?= e($r['customer_phone']) ?>)</td>
                            <td><?= e($r['payment_method'] ?? '-') ?></td>
                            <td><strong><?= e(format_currency($r['total_amount'])) ?></strong></td>
                            <td><?= booking_status_badge($r['booking_status']) ?></td>
                            <td><?= payment_status_badge($r['payment_status']) ?></td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    <?php endif; ?>
</div>

<?php require_once __DIR__ . '/../includes/admin-footer.php'; ?>
