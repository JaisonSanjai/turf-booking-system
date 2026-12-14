<?php
/**
 * Authentication, Session Security, CSRF Protection & Flash Messages
 */

if (session_status() === PHP_SESSION_NONE) {
    ini_set('session.use_strict_mode', '1');
    $isHttps = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => $isHttps,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/functions.php';

/**
 * Computes relative path prefix (empty on root pages, '../' inside admin/ or api/).
 */
function app_prefix(): string
{
    return defined('APP_DEPTH') ? APP_DEPTH : '';
}

function app_url(string $path = ''): string
{
    return app_prefix() . ltrim($path, '/');
}

/**
 * CSRF Token Helpers
 */
function csrf_token(): string
{
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function csrf_field(): string
{
    return '<input type="hidden" name="csrf_token" value="' . e(csrf_token()) . '">';
}

function verify_csrf(): bool
{
    $token = $_POST['csrf_token'] ?? '';
    return is_string($token)
        && isset($_SESSION['csrf_token'])
        && hash_equals($_SESSION['csrf_token'], $token);
}

/**
 * Flash Message Helpers
 */
function set_flash(string $type, string $message): void
{
    $_SESSION['flash_messages'][] = [
        'type' => $type,
        'message' => $message,
    ];
}

function get_flashes(): array
{
    $messages = $_SESSION['flash_messages'] ?? [];
    unset($_SESSION['flash_messages']);
    return $messages;
}

/**
 * User Authentication Helpers
 */
function is_user_logged_in(): bool
{
    return !empty($_SESSION['user_id']);
}

function current_user(): ?array
{
    if (!is_user_logged_in()) {
        return null;
    }

    $conn = db();
    $stmt = $conn->prepare('SELECT id, full_name, email, phone, city, status, created_at FROM users WHERE id = ? LIMIT 1');
    $userId = (int) $_SESSION['user_id'];
    $stmt->bind_param('i', $userId);
    $stmt->execute();
    $user = $stmt->get_result()->fetch_assoc();
    $stmt->close();

    if (!$user || $user['status'] !== 'active') {
        logout_user_session();
        return null;
    }

    $_SESSION['user_name'] = $user['full_name'];
    $_SESSION['user_email'] = $user['email'];
    return $user;
}

function login_user_session(array $user): void
{
    session_regenerate_id(true);
    $_SESSION['user_id'] = (int) $user['id'];
    $_SESSION['user_name'] = $user['full_name'];
    $_SESSION['user_email'] = $user['email'];
    $_SESSION['user_role'] = 'user';
}

function logout_user_session(): void
{
    unset($_SESSION['user_id'], $_SESSION['user_name'], $_SESSION['user_email'], $_SESSION['user_role']);
}

function require_user_login(): array
{
    $user = current_user();
    if (!$user) {
        $currentUri = $_SERVER['REQUEST_URI'] ?? 'dashboard.php';
        set_flash('warning', 'Please log in to your account to continue.');
        header('Location: ' . app_url('login.php?redirect=' . urlencode($currentUri)));
        exit;
    }
    return $user;
}

/**
 * Admin Authentication Helpers (Role-Based Access Control)
 */
function is_admin_logged_in(): bool
{
    return !empty($_SESSION['admin_id']) && ($_SESSION['admin_role_guard'] ?? '') === 'admin';
}

function current_admin(): ?array
{
    if (!is_admin_logged_in()) {
        return null;
    }

    $conn = db();
    $stmt = $conn->prepare('SELECT id, full_name, username, email, role, last_login, created_at FROM admins WHERE id = ? LIMIT 1');
    $adminId = (int) $_SESSION['admin_id'];
    $stmt->bind_param('i', $adminId);
    $stmt->execute();
    $admin = $stmt->get_result()->fetch_assoc();
    $stmt->close();

    if (!$admin) {
        logout_admin_session();
        return null;
    }
    return $admin;
}

function login_admin_session(array $admin): void
{
    session_regenerate_id(true);
    $_SESSION['admin_id'] = (int) $admin['id'];
    $_SESSION['admin_name'] = $admin['full_name'];
    $_SESSION['admin_username'] = $admin['username'];
    $_SESSION['admin_role'] = $admin['role'];
    $_SESSION['admin_role_guard'] = 'admin';
}

function logout_admin_session(): void
{
    unset(
        $_SESSION['admin_id'],
        $_SESSION['admin_name'],
        $_SESSION['admin_username'],
        $_SESSION['admin_role'],
        $_SESSION['admin_role_guard']
    );
}

function require_admin_login(): array
{
    $admin = current_admin();
    if (!$admin) {
        set_flash('warning', 'Administrator login is required to access that page.');
        header('Location: ' . app_url('admin/login.php'));
        exit;
    }
    return $admin;
}
