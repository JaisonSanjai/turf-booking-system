<?php
require_once __DIR__ . '/includes/auth.php';

if (is_user_logged_in()) {
    header('Location: dashboard.php');
    exit;
}

$errors = [];
$formData = [
    'full_name' => '',
    'email' => '',
    'phone' => '',
    'city' => 'Tiruchirappalli',
];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!verify_csrf()) {
        $errors[] = 'Invalid security token. Please refresh and try again.';
    } else {
        $formData['full_name'] = trim((string) ($_POST['full_name'] ?? ''));
        $formData['email'] = strtolower(trim((string) ($_POST['email'] ?? '')));
        $formData['phone'] = preg_replace('/\s+/', '', trim((string) ($_POST['phone'] ?? '')));
        $formData['city'] = trim((string) ($_POST['city'] ?? 'Tiruchirappalli'));
        $password = (string) ($_POST['password'] ?? '');
        $confirmPassword = (string) ($_POST['confirm_password'] ?? '');

        if (mb_strlen($formData['full_name']) < 2 || mb_strlen($formData['full_name']) > 100) {
            $errors[] = 'Please enter your full name (2 to 100 characters).';
        }
        if (!filter_var($formData['email'], FILTER_VALIDATE_EMAIL)) {
            $errors[] = 'Please provide a valid email address.';
        }
        if (!preg_match('/^[0-9+\-]{10,15}$/', $formData['phone'])) {
            $errors[] = 'Please enter a valid 10-digit phone number.';
        }
        if ($formData['city'] === '') {
            $formData['city'] = 'Tiruchirappalli';
        }
        if (strlen($password) < 6) {
            $errors[] = 'Password must be at least 6 characters long.';
        }
        if ($password !== $confirmPassword) {
            $errors[] = 'Password and confirm password do not match.';
        }

        if (empty($errors)) {
            $conn = db();
            $checkStmt = $conn->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
            $checkStmt->bind_param('s', $formData['email']);
            $checkStmt->execute();
            $exists = $checkStmt->get_result()->num_rows > 0;
            $checkStmt->close();

            if ($exists) {
                $errors[] = 'An account with this email already exists. Please log in instead.';
            } else {
                $hash = password_hash($password, PASSWORD_DEFAULT);
                $insertStmt = $conn->prepare('INSERT INTO users (full_name, email, phone, password_hash, city, status) VALUES (?, ?, ?, ?, ?, "active")');
                $insertStmt->bind_param('sssss', $formData['full_name'], $formData['email'], $formData['phone'], $hash, $formData['city']);
                $insertStmt->execute();
                $insertStmt->close();

                set_flash('success', 'Registration successful! Please log in with your email and password.');
                header('Location: login.php');
                exit;
            }
        }
    }
}

$pageTitle = 'Player Registration';
$activePage = 'register';
require_once __DIR__ . '/includes/header.php';
?>

<section class="auth-section">
    <div class="container auth-wrapper">
        <div class="auth-side-info">
            <span class="eyebrow">Join TurfArena</span>
            <h1>Create Your Player Account</h1>
            <p>Register in under a minute to reserve floodlit football and box cricket turfs with real-time slot confirmation.</p>
            <ul class="check-list">
                <li>Instant real-time slot locking &amp; confirmation receipts</li>
                <li>Track booking history &amp; payment statuses anytime</li>
                <li>Hassle-free online cancellation &amp; slot release</li>
                <li>Simulated UPI, Online &amp; Cash at Venue checkout</li>
            </ul>
        </div>

        <div class="card auth-card">
            <h2>Sign Up</h2>
            <p class="muted-text">Fill in your details below to get started.</p>

            <?php if (!empty($errors)): ?>
                <div class="alert alert-danger">
                    <ul class="error-list">
                        <?php foreach ($errors as $err): ?>
                            <li><?= e($err) ?></li>
                        <?php endforeach; ?>
                    </ul>
                </div>
            <?php endif; ?>

            <form method="POST" action="register.php" class="validated-form" novalidate>
                <?= csrf_field() ?>

                <div class="form-group">
                    <label for="full_name">Full Name</label>
                    <input type="text" id="full_name" name="full_name" class="form-control" value="<?= e($formData['full_name']) ?>" placeholder="e.g. Arjun Kumar" required minlength="2">
                </div>

                <div class="form-row-2">
                    <div class="form-group">
                        <label for="email">Email Address</label>
                        <input type="email" id="email" name="email" class="form-control" value="<?= e($formData['email']) ?>" placeholder="arjun@example.com" required>
                    </div>
                    <div class="form-group">
                        <label for="phone">Phone Number</label>
                        <input type="tel" id="phone" name="phone" class="form-control" value="<?= e($formData['phone']) ?>" placeholder="9876543210" pattern="[0-9+\-\s]{10,15}" required>
                    </div>
                </div>

                <div class="form-group">
                    <label for="city">City</label>
                    <input type="text" id="city" name="city" class="form-control" value="<?= e($formData['city']) ?>" placeholder="Tiruchirappalli" required>
                </div>

                <div class="form-row-2">
                    <div class="form-group">
                        <label for="password">Password</label>
                        <input type="password" id="password" name="password" class="form-control" placeholder="Min 6 characters" required minlength="6">
                    </div>
                    <div class="form-group">
                        <label for="confirm_password">Confirm Password</label>
                        <input type="password" id="confirm_password" name="confirm_password" class="form-control" placeholder="Re-enter password" required minlength="6">
                    </div>
                </div>

                <button type="submit" class="btn btn-primary btn-block btn-lg">Create Account</button>
            </form>

            <p class="auth-switch">Already have an account? <a href="login.php">Login here</a></p>
        </div>
    </div>
</section>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
