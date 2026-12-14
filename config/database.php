<?php
/**
 * Database Configuration - Turf Booking System
 * Uses MySQLi with prepared statements, UTF-8mb4, and Asia/Kolkata timezone.
 */

date_default_timezone_set('Asia/Kolkata');

define('DB_HOST', '127.0.0.1');
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_NAME', 'turf_booking_system');
define('DB_PORT', 3306);

mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

$conn = null;
$db_connection_error = null;

try {
    $conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME, DB_PORT);
    $conn->set_charset('utf8mb4');
    $conn->query("SET time_zone = '+05:30'");
} catch (mysqli_sql_exception $e) {
    $db_connection_error = $e->getMessage();
}

/**
 * Returns active MySQLi connection or renders a clear setup guide if DB is not ready.
 */
function db(): mysqli
{
    global $conn, $db_connection_error;

    if ($conn instanceof mysqli) {
        return $conn;
    }

    http_response_code(503);
    $err = htmlspecialchars((string) $db_connection_error, ENT_QUOTES, 'UTF-8');
    echo <<<HTML
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Database Setup Required - Turf Booking System</title>
    <style>
        body { font-family: system-ui, -apple-system, sans-serif; background: #081224; color: #e2e8f0; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 24px; }
        .card { max-width: 640px; background: #0f1d36; border: 1px solid #1e3a5f; border-radius: 16px; padding: 32px; box-shadow: 0 20px 50px rgba(0,0,0,.45); }
        h1 { color: #22c55e; margin-top: 0; font-size: 1.5rem; }
        code { background: #081224; padding: 2px 8px; border-radius: 6px; color: #34d399; }
        ol { line-height: 1.8; padding-left: 20px; }
        .err { background: rgba(239,68,68,.12); border: 1px solid rgba(239,68,68,.35); color: #fca5a5; padding: 12px 14px; border-radius: 10px; font-size: 0.9rem; margin-top: 16px; word-break: break-word; }
    </style>
</head>
<body>
    <div class="card">
        <h1>Database Connection Pending</h1>
        <p>The <strong>Turf Booking System</strong> could not connect to MySQL. Please verify your XAMPP setup:</p>
        <ol>
            <li>Open <strong>XAMPP Control Panel</strong> and start <strong>Apache</strong> and <strong>MySQL</strong>.</li>
            <li>Open <code>http://localhost/phpmyadmin</code> in your browser.</li>
            <li>Import <code>database/turf_booking_system.sql</code> to create the <code>turf_booking_system</code> database and sample records.</li>
            <li>Verify credentials in <code>config/database.php</code> (default: host <code>127.0.0.1</code>, user <code>root</code>, empty password).</li>
        </ol>
        <div class="err"><strong>MySQL Error:</strong> {$err}</div>
    </div>
</body>
</html>
HTML;
    exit;
}
