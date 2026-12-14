<?php
define('APP_DEPTH', '../');
require_once __DIR__ . '/../includes/auth.php';

if (is_admin_logged_in()) {
    header('Location: dashboard.php');
    exit;
}

$errors = [];
$identifier = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!verify_csrf()) {
        $errors[] = 'Security token mismatch. Please refresh and try again.';
    } else {
        $identifier = trim((string) ($_POST['identifier'] ?? ''));
        $password = (string) ($_POST['password'] ?? '');

        if ($identifier === '' || $password === '') {
            $errors[] = 'Please enter both admin username/email and password.';
        } else {
            $conn = db();
            $stmt = $conn->prepare('SELECT id, full_name, username, email, password_hash, role FROM admins WHERE username = ? OR email = ? LIMIT 1');
            $stmt->bind_param('ss', $identifier, $identifier);
            $stmt->execute();
            $admin = $stmt->get_result()->fetch_assoc();
            $stmt->close();

            if (!$admin || !password_verify($password, $admin['password_hash'])) {
                $errors[] = 'Invalid administrator credentials.';
            } else {
                $upd = $conn->prepare('UPDATE admins SET last_login = NOW() WHERE id = ?');
                $adminId = (int) $admin['id'];
                $upd->bind_param('i', $adminId);
                $upd->execute();
                $upd->close();

                login_admin_session($admin);
                set_flash('success', 'Welcome to the Admin Control Panel, ' . $admin['full_name'] . '.');
                header('Location: dashboard.php');
                exit;
            }
        }
    }
}
$flashes = get_flashes();
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Admin Login | Turf Booking System</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="../assets/css/style.css">
</head>
<body class="admin-login-body">
<div class="admin-login-wrapper">
    <div class="card auth-card admin-auth-card">
        <div class="admin-login-brand">
            <span class="brand-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="2" y="4" width="20" height="16" rx="2"></rect>
                    <line x1="12" y1="4" x2="12" y2="20"></line>
                    <circle cx="12" cy="12" r="3"></circle>
                </svg>
            </span>
            <div>
                <span class="eyebrow">Restricted Portal</span>
                <h1>Admin Login</h1>
            </div>
        </div>

        <?php foreach ($flashes as $f): ?>
            <div class="alert alert-<?= e($f['type']) ?>"><span><?= e($f['message']) ?></span></div>
        <?php endforeach; ?>

        <?php if (!empty($errors)): ?>
            <div class="alert alert-danger">
                <ul class="error-list">
                    <?php foreach ($errors as $err): ?>
                        <li><?= e($err) ?></li>
                    <?php endforeach; ?>
                </ul>
            </div>
        <?php endif; ?>

        <form method="POST" action="login.php" class="validated-form" novalidate>
            <?= csrf_field() ?>
            <div class="form-group">
                <label for="identifier">Admin Username or Email</label>
                <input type="text" id="identifier" name="identifier" class="form-control" value="<?= e($identifier) ?>" placeholder="admin" required>
            </div>
            <div class="form-group">
                <label for="password">Password</label>
                <input type="password" id="password" name="password" class="form-control" placeholder="Enter admin password" required>
            </div>
            <button type="submit" class="btn btn-primary btn-block btn-lg">Sign In to Admin Panel</button>
        </form>

        <div class="demo-credentials-box" style="margin-top: 20px;">
            <strong>Default Admin Credentials</strong>
            <div>Username: <code>admin</code> (or <code>admin@turfbooking.com</code>)</div>
            <div>Password: <code>admin123</code></div>
        </div>

        <p class="auth-switch"><a href="../index.php">&larr; Return to Turf Booking Website</a></p>
    </div>
</div>
</body>
</html>
