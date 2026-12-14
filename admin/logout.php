<?php
define('APP_DEPTH', '../');
require_once __DIR__ . '/../includes/auth.php';

logout_admin_session();
set_flash('success', 'Admin session ended securely.');
header('Location: login.php');
exit;
