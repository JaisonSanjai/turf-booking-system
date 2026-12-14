<?php
require_once __DIR__ . '/includes/auth.php';
$user = require_user_login();
$conn = db();

// Handle inline profile update
if ($_SERVER['REQUEST_METHOD'] === 'POST' && ($_POST['action'] ?? '') === 'update_profile') {
    if (!verify_csrf()) {
        set_flash('danger', 'Security verification failed.');
    } else {
        $fullName = trim((string) ($_POST['full_name'] ?? ''));
        $phone = preg_replace('/\s+/', '', trim((string) ($_POST['phone'] ?? '')));
        $city = trim((string) ($_POST['city'] ?? ''));

        if (mb_strlen($fullName) < 2 || !preg_match('/^[0-9+\-]{10,15}$/', $phone) || $city === '') {
            set_flash('danger', 'Please provide valid name, phone (10+ digits), and city.');
        } else {
            $upd = $conn->prepare('UPDATE users SET full_name = ?, phone = ?, city = ? WHERE id = ?');
            $upd->bind_param('sssi', $fullName, $phone, $city, $user['id']);
            $upd->execute();
            $upd->close();
            set_flash('success', 'Profile details updated successfully.');
        }
    }
    header('Location: dashboard.php');
    exit;
}

// Re-fetch user stats
$statStmt = $conn->prepare("
    SELECT
        COUNT(*) AS total_bookings,
        SUM(CASE WHEN booking_status = 'Confirmed' THEN 1 ELSE 0 END) AS confirmed_bookings,
        SUM(CASE WHEN booking_status = 'Pending' THEN 1 ELSE 0 END) AS pending_bookings,
        COALESCE(SUM(CASE WHEN payment_status = 'Paid' THEN total_amount ELSE 0 END), 0) AS total_spent
    FROM bookings
    WHERE user_id = ?
");
$statStmt->bind_param('i', $user['id']);
$statStmt->execute();
$stats = $statStmt->get_result()->fetch_assoc();
$statStmt->close();

// Recent bookings
$recentStmt = $conn->prepare("
    SELECT b.*, t.turf_name, t.location, t.image_path, s.slot_label
    FROM bookings b
    INNER JOIN turfs t ON t.id = b.turf_id
    INNER JOIN turf_slots s ON s.id = b.slot_id
    WHERE b.user_id = ?
    ORDER BY b.created_at DESC
    LIMIT 6
");
$recentStmt->bind_param('i', $user['id']);
$recentStmt->execute();
$recentBookings = $recentStmt->get_result()->fetch_all(MYSQLI_ASSOC);
$recentStmt->close();

// Available turfs for quick booking
$turfList = $conn->query("SELECT id, turf_name, price_per_hour FROM turfs WHERE status = 'available' ORDER BY id ASC")->fetch_all(MYSQLI_ASSOC);

$pageTitle = 'Player Dashboard';
$activePage = 'dashboard';
require_once __DIR__ . '/includes/header.php';
?>

<section class="page-banner">
    <div class="container banner-flex">
        <div>
            <span class="eyebrow">Player Portal</span>
            <h1>Welcome, <?= e($user['full_name']) ?></h1>
            <p>Manage your turf bookings, check payment statuses, and reserve your next match.</p>
        </div>
        <div class="banner-actions">
            <a href="booking.php" class="btn btn-primary">+ Book New Slot</a>
            <a href="my-bookings.php" class="btn btn-outline">Full Booking History</a>
        </div>
    </div>
</section>

<section class="section">
    <div class="container">
        <div class="kpi-grid">
            <div class="kpi-card">
                <span class="kpi-label">Total Bookings</span>
                <strong class="kpi-value"><?= (int) ($stats['total_bookings'] ?? 0) ?></strong>
            </div>
            <div class="kpi-card kpi-success">
                <span class="kpi-label">Confirmed Matches</span>
                <strong class="kpi-value"><?= (int) ($stats['confirmed_bookings'] ?? 0) ?></strong>
            </div>
            <div class="kpi-card kpi-warning">
                <span class="kpi-label">Pending Bookings</span>
                <strong class="kpi-value"><?= (int) ($stats['pending_bookings'] ?? 0) ?></strong>
            </div>
            <div class="kpi-card kpi-info">
                <span class="kpi-label">Total Amount Paid</span>
                <strong class="kpi-value"><?= e(format_currency($stats['total_spent'] ?? 0)) ?></strong>
            </div>
        </div>

        <div class="dashboard-split">
            <div class="card">
                <div class="card-header-inline">
                    <h2>Recent Bookings</h2>
                    <a href="my-bookings.php" class="btn btn-ghost btn-sm">View All &rarr;</a>
                </div>

                <?php if (empty($recentBookings)): ?>
                    <div class="empty-state-compact">
                        <p>You haven't booked any turf slots yet.</p>
                        <a href="booking.php" class="btn btn-primary btn-sm">Book Your First Slot</a>
                    </div>
                <?php else: ?>
                    <div class="table-responsive">
                        <table class="data-table">
                            <thead>
                                <tr>
                                    <th>Code</th>
                                    <th>Turf &amp; Date</th>
                                    <th>Amount</th>
                                    <th>Booking</th>
                                    <th>Payment</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                <?php foreach ($recentBookings as $b): ?>
                                    <tr>
                                        <td><strong><?= e($b['booking_code']) ?></strong></td>
                                        <td>
                                            <div><?= e($b['turf_name']) ?></div>
                                            <small class="muted-text"><?= e(format_date_display($b['booking_date'])) ?> &bull; <?= e(format_time_12h($b['start_time'])) ?> - <?= e(format_time_12h($b['end_time'])) ?></small>
                                        </td>
                                        <td><?= e(format_currency($b['total_amount'])) ?></td>
                                        <td><?= booking_status_badge($b['booking_status']) ?></td>
                                        <td><?= payment_status_badge($b['payment_status']) ?></td>
                                        <td class="table-actions">
                                            <?php if ($b['booking_status'] !== 'Cancelled' && $b['payment_status'] !== 'Paid'): ?>
                                                <a href="payment.php?booking_id=<?= (int) $b['id'] ?>" class="btn btn-primary btn-xs">Pay</a>
                                            <?php endif; ?>
                                            <a href="booking-confirmation.php?booking_id=<?= (int) $b['id'] ?>" class="btn btn-outline btn-xs">Receipt</a>
                                        </td>
                                    </tr>
                                <?php endforeach; ?>
                            </tbody>
                        </table>
                    </div>
                <?php endif; ?>
            </div>

            <div class="dashboard-side-stack">
                <div class="card">
                    <h2>Quick Reserve</h2>
                    <form action="booking.php" method="GET" class="stack-form">
                        <div class="form-group">
                            <label for="dash_turf">Choose Turf</label>
                            <select name="turf_id" id="dash_turf" class="form-control">
                                <?php foreach ($turfList as $t): ?>
                                    <option value="<?= (int) $t['id'] ?>"><?= e($t['turf_name']) ?> (<?= e(format_currency($t['price_per_hour'])) ?>/hr)</option>
                                <?php endforeach; ?>
                            </select>
                        </div>
                        <div class="form-row-2">
                            <div class="form-group">
                                <label for="dash_date">Date</label>
                                <input type="date" name="date" id="dash_date" class="form-control" value="<?= e(date('Y-m-d')) ?>" min="<?= e(date('Y-m-d')) ?>">
                            </div>
                            <div class="form-group">
                                <label for="dash_duration">Duration</label>
                                <select name="duration" id="dash_duration" class="form-control">
                                    <option value="1">1 Hour</option>
                                    <option value="2">2 Hours</option>
                                    <option value="3">3 Hours</option>
                                </select>
                            </div>
                        </div>
                        <button type="submit" class="btn btn-primary btn-block">Check Slots &amp; Book</button>
                    </form>
                </div>

                <div class="card">
                    <h2>My Profile</h2>
                    <form method="POST" action="dashboard.php" class="stack-form">
                        <?= csrf_field() ?>
                        <input type="hidden" name="action" value="update_profile">
                        <div class="form-group">
                            <label for="prof_name">Full Name</label>
                            <input type="text" id="prof_name" name="full_name" class="form-control" value="<?= e($user['full_name']) ?>" required>
                        </div>
                        <div class="form-group">
                            <label>Email</label>
                            <input type="email" class="form-control" value="<?= e($user['email']) ?>" disabled>
                        </div>
                        <div class="form-row-2">
                            <div class="form-group">
                                <label for="prof_phone">Phone</label>
                                <input type="tel" id="prof_phone" name="phone" class="form-control" value="<?= e($user['phone']) ?>" required>
                            </div>
                            <div class="form-group">
                                <label for="prof_city">City</label>
                                <input type="text" id="prof_city" name="city" class="form-control" value="<?= e($user['city']) ?>" required>
                            </div>
                        </div>
                        <button type="submit" class="btn btn-outline btn-block">Save Profile Changes</button>
                    </form>
                </div>
            </div>
        </div>
    </div>
</section>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
