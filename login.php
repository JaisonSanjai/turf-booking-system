<?php
require_once __DIR__ . '/includes/auth.php';

if (is_user_logged_in()) {
    header('Location: dashboard.php');
    exit;
}

$errors = [];
$email = '';
$redirectTarget = preg_replace('/[\r\n]/', '', trim((string) ($_GET['redirect'] ?? $_POST['redirect'] ?? '')));

// Keep redirect strictly relative to this app to prevent open redirects
$safeRedirect = 'dashboard.php';
if ($redirectTarget !== '' && !preg_match('#^https?://#i', $redirectTarget) && strpos($redirectTarget, '//') !== 0) {
    $safeRedirect = $redirectTarget;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!verify_csrf()) {
        $errors[] = 'Invalid security token. Please refresh and try again.';
    } else {
        $email = strtolower(trim((string) ($_POST['email'] ?? '')));
        $password = (string) ($_POST['password'] ?? '');

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $errors[] = 'Please enter a valid email address.';
        }
        if ($password === '') {
            $errors[] = 'Please enter your password.';
        }

        if (empty($errors)) {
            $conn = db();
            $stmt = $conn->prepare('SELECT id, full_name, email, phone, password_hash, status FROM users WHERE email = ? LIMIT 1');
            $stmt->bind_param('s', $email);
            $stmt->execute();
            $user = $stmt->get_result()->fetch_assoc();
            $stmt->close();

            if (!$user || !password_verify($password, $user['password_hash'])) {
                $errors[] = 'Invalid email or password. Please check your credentials.';
            } elseif ($user['status'] !== 'active') {
                $errors[] = 'Your account has been suspended by the administrator.';
            } else {
                login_user_session($user);
                set_flash('success', 'Welcome back, ' . $user['full_name'] . '!');
                header('Location: ' . $safeRedirect);
                exit;
            }
        }
    }
}

$pageTitle = 'Player Login';
$activePage = 'login';
require_once __DIR__ . '/includes/header.php';
?>

<section class="auth-section">
    <div class="container auth-wrapper">
        <div class="auth-side-info">
            <span class="eyebrow">Welcome Back</span>
            <h1>Sign In to Book Your Slot</h1>
            <p>Access your personalized player dashboard, reserve upcoming turf slots, pay seamlessly, and download confirmation receipts.</p>
            <div class="demo-credentials-box">
                <strong>Demo Player Account (Testing)</strong>
                <div>Email: <code>arjun@example.com</code></div>
                <div>Password: <code>user123</code></div>
            </div>
        </div>

        <div class="card auth-card">
            <h2>Player Login</h2>
            <p class="muted-text">Enter your registered email and password.</p>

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
                <input type="hidden" name="redirect" value="<?= e($redirectTarget) ?>">

                <div class="form-group">
                    <label for="email">Email Address</label>
                    <input type="email" id="email" name="email" class="form-control" value="<?= e($email) ?>" placeholder="arjun@example.com" required>
                </div>

                <div class="form-group">
                    <label for="password">Password</label>
                    <input type="password" id="password" name="password" class="form-control" placeholder="Enter your password" required>
                </div>

                <button type="submit" class="btn btn-primary btn-block btn-lg">Sign In</button>
            </form>

            <p class="auth-switch">New player? <a href="register.php">Create an account</a> &bull; <a href="admin/login.php">Admin Login</a></p>
        </div>
    </div>
</section>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
