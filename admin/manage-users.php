<?php
define('APP_DEPTH', '../');
require_once __DIR__ . '/../includes/auth.php';
require_admin_login();
$conn = db();

if ($_SERVER['REQUEST_METHOD'] === 'POST' && ($_POST['action'] ?? '') === 'toggle_status') {
    if (!verify_csrf()) {
        set_flash('danger', 'Security verification failed.');
    } else {
        $uid = (int) ($_POST['user_id'] ?? 0);
        $upd = $conn->prepare("UPDATE users SET status = IF(status = 'active', 'blocked', 'active') WHERE id = ?");
        $upd->bind_param('i', $uid);
        $upd->execute();
        $upd->close();
        set_flash('success', 'Customer account status updated.');
    }
    header('Location: manage-users.php');
    exit;
}

$search = trim((string) ($_GET['q'] ?? ''));

$sql = "
    SELECT u.*,
           COUNT(b.id) AS booking_count,
           COALESCE(SUM(CASE WHEN b.payment_status = 'Paid' THEN b.total_amount ELSE 0 END), 0) AS total_spent
    FROM users u
    LEFT JOIN bookings b ON b.user_id = u.id
    WHERE 1=1
";
$types = '';
$params = [];

if ($search !== '') {
    $sql .= " AND (u.full_name LIKE ? OR u.email LIKE ? OR u.phone LIKE ? OR u.city LIKE ?)";
    $like = '%' . $search . '%';
    $types .= 'ssss';
    array_push($params, $like, $like, $like, $like);
}
$sql .= " GROUP BY u.id ORDER BY u.created_at DESC";

$stmt = $conn->prepare($sql);
if ($types !== '') {
    $stmt->bind_param($types, ...$params);
}
$stmt->execute();
$users = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
$stmt->close();

$pageTitle = 'Manage Customers';
$adminPage = 'users';
require_once __DIR__ . '/../includes/admin-header.php';
?>

<div class="card" style="margin-bottom: 20px;">
    <form method="GET" action="manage-users.php" class="inline-filter-row">
        <div class="form-group" style="flex: 1; margin-bottom: 0;">
            <label for="u_search">Search Registered Customers</label>
            <input type="text" id="u_search" name="q" class="form-control" value="<?= e($search) ?>" placeholder="Search by name, email, phone, or city...">
        </div>
        <button type="submit" class="btn btn-primary">Search</button>
        <a href="manage-users.php" class="btn btn-outline">Reset</a>
    </form>
</div>

<div class="card">
    <div class="card-header-inline">
        <h2>Registered Customers (<?= count($users) ?>)</h2>
    </div>

    <?php if (empty($users)): ?>
        <div class="empty-state-compact"><p>No customers found.</p></div>
    <?php else: ?>
        <div class="table-responsive">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Customer Name</th>
                        <th>Contact</th>
                        <th>City</th>
                        <th>Bookings</th>
                        <th>Total Paid</th>
                        <th>Status</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($users as $u): ?>
                        <tr>
                            <td>#<?= (int) $u['id'] ?></td>
                            <td>
                                <strong><?= e($u['full_name']) ?></strong>
                                <div class="muted-text">Joined <?= e(format_date_display($u['created_at'])) ?></div>
                            </td>
                            <td>
                                <div><?= e($u['email']) ?></div>
                                <small class="muted-text"><?= e($u['phone']) ?></small>
                            </td>
                            <td><?= e($u['city']) ?></td>
                            <td><?= (int) $u['booking_count'] ?></td>
                            <td><strong><?= e(format_currency($u['total_spent'])) ?></strong></td>
                            <td>
                                <?= $u['status'] === 'active'
                                    ? '<span class="badge badge-success">Active</span>'
                                    : '<span class="badge badge-danger">Blocked</span>' ?>
                            </td>
                            <td>
                                <form method="POST" action="manage-users.php" class="inline-form">
                                    <?= csrf_field() ?>
                                    <input type="hidden" name="action" value="toggle_status">
                                    <input type="hidden" name="user_id" value="<?= (int) $u['id'] ?>">
                                    <button type="submit" class="btn btn-outline btn-xs">
                                        <?= $u['status'] === 'active' ? 'Block' : 'Activate' ?>
                                    </button>
                                </form>
                            </td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    <?php endif; ?>
</div>

<?php require_once __DIR__ . '/../includes/admin-footer.php'; ?>
