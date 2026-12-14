<?php
require_once __DIR__ . '/includes/auth.php';

logout_user_session();
set_flash('success', 'You have been logged out securely.');
header('Location: login.php');
exit;
