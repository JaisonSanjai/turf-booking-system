<?php
if (!defined('APP_DEPTH')) {
    define('APP_DEPTH', '../');
}
require_once __DIR__ . '/auth.php';
$adminUser = require_admin_login();
$pageTitle = $pageTitle ?? 'Admin Dashboard';
$adminPage = $adminPage ?? 'dashboard';
$flashes = get_flashes();
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= e($pageTitle) ?> | Admin - Turf Booking System</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="<?= e(app_url('assets/css/style.css')) ?>">
</head>
<body class="admin-body">
<div class="admin-layout">
    <aside class="admin-sidebar" id="adminSidebar">
        <div class="admin-brand">
            <a href="<?= e(app_url('admin/dashboard.php')) ?>" class="brand">
                <span class="brand-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="2" y="4" width="20" height="16" rx="2"></rect>
                        <line x1="12" y1="4" x2="12" y2="20"></line>
                        <circle cx="12" cy="12" r="3"></circle>
                    </svg>
                </span>
                <span class="brand-text">
                    <strong>TurfArena</strong>
                    <small>Admin Control</small>
                </span>
            </a>
            <button type="button" class="sidebar-close" id="sidebarClose" aria-label="Close sidebar">&times;</button>
        </div>

        <nav class="admin-nav">
            <div class="admin-nav-label">Overview</div>
            <a href="dashboard.php" class="<?= $adminPage === 'dashboard' ? 'active' : '' ?>">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="3" width="7" height="7" rx="1"></rect><rect x="3" y="14" width="7" height="7" rx="1"></rect><rect x="14" y="14" width="7" height="7" rx="1"></rect></svg>
                <span>Dashboard</span>
            </a>

            <div class="admin-nav-label">Management</div>
            <a href="manage-turfs.php" class="<?= $adminPage === 'turfs' ? 'active' : '' ?>">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"></rect><line x1="12" y1="5" x2="12" y2="19"></line></svg>
                <span>Manage Turfs</span>
            </a>
            <a href="manage-slots.php" class="<?= $adminPage === 'slots' ? 'active' : '' ?>">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"></circle><polyline points="12 7 12 12 15 15"></polyline></svg>
                <span>Manage Time Slots</span>
            </a>
            <a href="manage-bookings.php" class="<?= $adminPage === 'bookings' ? 'active' : '' ?>">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                <span>Manage Bookings</span>
            </a>
            <a href="manage-users.php" class="<?= $adminPage === 'users' ? 'active' : '' ?>">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
                <span>Manage Customers</span>
            </a>
            <a href="manage-payments.php" class="<?= $adminPage === 'payments' ? 'active' : '' ?>">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="4" width="22" height="16" rx="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line></svg>
                <span>Manage Payments</span>
            </a>
            <a href="reports.php" class="<?= $adminPage === 'reports' ? 'active' : '' ?>">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>
                <span>Booking Reports</span>
            </a>
        </nav>

        <div class="admin-sidebar-footer">
            <a href="<?= e(app_url('index.php')) ?>" class="btn btn-outline btn-sm btn-block">View Public Site</a>
            <a href="logout.php" class="btn btn-danger-outline btn-sm btn-block">Logout Admin</a>
        </div>
    </aside>

    <div class="admin-main">
        <header class="admin-topbar">
            <div class="admin-topbar-left">
                <button type="button" class="sidebar-toggle" id="sidebarToggle" aria-label="Open menu">
                    <span></span><span></span><span></span>
                </button>
                <div>
                    <h1 class="admin-page-title"><?= e($pageTitle) ?></h1>
                </div>
            </div>
            <div class="admin-topbar-right">
                <div class="admin-profile-chip">
                    <span class="avatar-dot"><?= e(strtoupper(substr($adminUser['full_name'], 0, 1))) ?></span>
                    <div>
                        <strong><?= e($adminUser['full_name']) ?></strong>
                        <small><?= e($adminUser['role']) ?></small>
                    </div>
                </div>
            </div>
        </header>

        <main class="admin-content">
            <?php if (!empty($flashes)): ?>
                <div class="flash-container-inline">
                    <?php foreach ($flashes as $flash): ?>
                        <div class="alert alert-<?= e($flash['type']) ?>" role="alert">
                            <span><?= e($flash['message']) ?></span>
                            <button type="button" class="alert-close" aria-label="Close alert">&times;</button>
                        </div>
                    <?php endforeach; ?>
                </div>
            <?php endif; ?>
