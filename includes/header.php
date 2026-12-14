<?php
require_once __DIR__ . '/auth.php';
$pageTitle = $pageTitle ?? 'Turf Booking System';
$activePage = $activePage ?? '';
$loggedUser = current_user();
$flashes = get_flashes();
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= e($pageTitle) ?> | Turf Booking System</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="<?= e(app_url('assets/css/style.css')) ?>">
</head>
<body class="<?= e($bodyClass ?? '') ?>">
<header class="navbar">
    <div class="container nav-inner">
        <a href="<?= e(app_url('index.php')) ?>" class="brand">
            <span class="brand-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="2" y="4" width="20" height="16" rx="2"></rect>
                    <line x1="12" y1="4" x2="12" y2="20"></line>
                    <circle cx="12" cy="12" r="3"></circle>
                    <path d="M2 9h3v6H2"></path>
                    <path d="M22 9h-3v6h3"></path>
                </svg>
            </span>
            <span class="brand-text">
                <strong>TurfArena</strong>
                <small>Turf Booking System</small>
            </span>
        </a>

        <button class="nav-toggle" id="navToggle" type="button" aria-label="Toggle Navigation" aria-expanded="false">
            <span></span><span></span><span></span>
        </button>

        <nav class="nav-menu" id="navMenu">
            <ul class="nav-links">
                <li><a href="<?= e(app_url('index.php')) ?>" class="<?= $activePage === 'home' ? 'active' : '' ?>">Home</a></li>
                <li><a href="<?= e(app_url('turfs.php')) ?>" class="<?= $activePage === 'turfs' ? 'active' : '' ?>">Available Turfs</a></li>
                <li><a href="<?= e(app_url('booking.php')) ?>" class="<?= $activePage === 'booking' ? 'active' : '' ?>">Book Slot</a></li>
                <?php if ($loggedUser): ?>
                    <li><a href="<?= e(app_url('dashboard.php')) ?>" class="<?= $activePage === 'dashboard' ? 'active' : '' ?>">Dashboard</a></li>
                    <li><a href="<?= e(app_url('my-bookings.php')) ?>" class="<?= $activePage === 'my-bookings' ? 'active' : '' ?>">My Bookings</a></li>
                <?php else: ?>
                    <li><a href="<?= e(app_url('index.php#facilities')) ?>">Facilities</a></li>
                    <li><a href="<?= e(app_url('index.php#contact')) ?>">Contact</a></li>
                <?php endif; ?>
            </ul>

            <div class="nav-actions">
                <?php if ($loggedUser): ?>
                    <a href="<?= e(app_url('dashboard.php')) ?>" class="user-pill" title="Signed in as <?= e($loggedUser['full_name']) ?>">
                        <span class="avatar-dot"><?= e(strtoupper(substr($loggedUser['full_name'], 0, 1))) ?></span>
                        <span><?= e(explode(' ', $loggedUser['full_name'])[0]) ?></span>
                    </a>
                    <a href="<?= e(app_url('logout.php')) ?>" class="btn btn-outline btn-sm">Logout</a>
                <?php else: ?>
                    <a href="<?= e(app_url('admin/login.php')) ?>" class="btn btn-ghost btn-sm">Admin</a>
                    <a href="<?= e(app_url('login.php')) ?>" class="btn btn-outline btn-sm">Login</a>
                    <a href="<?= e(app_url('register.php')) ?>" class="btn btn-primary btn-sm">Register</a>
                <?php endif; ?>
            </div>
        </nav>
    </div>
</header>

<?php if (!empty($flashes)): ?>
<div class="container flash-container">
    <?php foreach ($flashes as $flash): ?>
        <div class="alert alert-<?= e($flash['type']) ?>" role="alert">
            <span><?= e($flash['message']) ?></span>
            <button type="button" class="alert-close" aria-label="Close alert">&times;</button>
        </div>
    <?php endforeach; ?>
</div>
<?php endif; ?>
