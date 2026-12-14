<?php
require_once __DIR__ . '/includes/auth.php';
$user = require_user_login();
$conn = db();

$bookingId = isset($_REQUEST['booking_id']) ? (int) $_REQUEST['booking_id'] : 0;

$stmt = $conn->prepare("
    SELECT b.*, t.turf_name, t.location, t.image_path, s.slot_label
    FROM bookings b
    INNER JOIN turfs t ON t.id = b.turf_id
    INNER JOIN turf_slots s ON s.id = b.slot_id
    WHERE b.id = ? AND b.user_id = ?
    LIMIT 1
");
$userId = (int) $user['id'];
$stmt->bind_param('ii', $bookingId, $userId);
$stmt->execute();
$booking = $stmt->get_result()->fetch_assoc();
$stmt->close();

if (!$booking) {
    set_flash('warning', 'Booking record not found.');
    header('Location: my-bookings.php');
    exit;
}

if ($booking['booking_status'] === 'Cancelled') {
    set_flash('warning', 'This booking has been cancelled and cannot be paid.');
    header('Location: booking-confirmation.php?booking_id=' . $bookingId);
    exit;
}

if ($booking['payment_status'] === 'Paid') {
    header('Location: booking-confirmation.php?booking_id=' . $bookingId);
    exit;
}

$errors = [];
$selectedMethod = $_POST['payment_method'] ?? 'UPI';
$upiIdInput = trim((string) ($_POST['upi_id'] ?? ''));

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!verify_csrf()) {
        $errors[] = 'Security token mismatch. Please refresh and try again.';
    } else {
        $method = (string) ($_POST['payment_method'] ?? '');
        $allowedMethods = ['UPI', 'Cash', 'Online Simulation'];
        if (!in_array($method, $allowedMethods, true)) {
            $errors[] = 'Please select a valid payment method.';
        }

        $upiId = null;
        if ($method === 'UPI') {
            $upiId = trim((string) ($_POST['upi_id'] ?? ''));
            if (!preg_match('/^[a-zA-Z0-9.\-_]{2,}@[a-zA-Z0-9]{2,}$/', $upiId)) {
                $errors[] = 'Please enter a valid UPI ID (e.g. player@oksbi).';
            }
        }

        $simOutcome = (string) ($_POST['sim_outcome'] ?? 'success');
        if ($method === 'Online Simulation') {
            $cardHolder = trim((string) ($_POST['card_holder'] ?? ''));
            $cardLast4 = preg_replace('/\D/', '', (string) ($_POST['card_last4'] ?? ''));
            if (mb_strlen($cardHolder) < 2) {
                $errors[] = 'Please enter cardholder / account holder name for simulation.';
            }
            if (strlen($cardLast4) !== 4) {
                $errors[] = 'Please enter any 4 simulated card digits (e.g. 4242).';
            }
        }

        if (empty($errors)) {
            $conn->begin_transaction();
            try {
                // Re-lock booking row
                $lock = $conn->prepare('SELECT id, total_amount, booking_status, payment_status FROM bookings WHERE id = ? AND user_id = ? FOR UPDATE');
                $lock->bind_param('ii', $bookingId, $userId);
                $lock->execute();
                $lockedBooking = $lock->get_result()->fetch_assoc();
                $lock->close();

                if (!$lockedBooking || $lockedBooking['booking_status'] === 'Cancelled') {
                    throw new RuntimeException('Booking is no longer active.');
                }
                if ($lockedBooking['payment_status'] === 'Paid') {
                    $conn->commit();
                    header('Location: booking-confirmation.php?booking_id=' . $bookingId);
                    exit;
                }

                $amount = (float) $lockedBooking['total_amount'];
                $txnRef = generate_transaction_ref($conn, $method);

                if ($method === 'Cash') {
                    $payStatus = 'Pending';
                    $newBookingStatus = 'Pending';
                    $paidAt = null;
                    $remarks = 'Cash payment selected — pay at turf reception before kickoff.';
                } elseif ($simOutcome === 'failed') {
                    $payStatus = 'Failed';
                    $newBookingStatus = 'Pending';
                    $paidAt = null;
                    $remarks = "Simulated {$method} payment declined for academic test.";
                } else {
                    $payStatus = 'Paid';
                    $newBookingStatus = 'Confirmed';
                    $paidAt = date('Y-m-d H:i:s');
                    $remarks = "Simulated {$method} payment completed successfully.";
                }

                $payIns = $conn->prepare("
                    INSERT INTO payments (booking_id, user_id, amount, payment_method, upi_id, transaction_ref, payment_status, paid_at, remarks)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                ");
                $payIns->bind_param('iidssssss', $bookingId, $userId, $amount, $method, $upiId, $txnRef, $payStatus, $paidAt, $remarks);
                $payIns->execute();
                $payIns->close();

                $updBook = $conn->prepare('UPDATE bookings SET booking_status = ?, payment_status = ? WHERE id = ?');
                $updBook->bind_param('ssi', $newBookingStatus, $payStatus, $bookingId);
                $updBook->execute();
                $updBook->close();

                $conn->commit();

                if ($payStatus === 'Failed') {
                    set_flash('danger', "Simulated payment failed (Ref: {$txnRef}). You may retry with another method.");
                    header('Location: payment.php?booking_id=' . $bookingId);
                    exit;
                }

                if ($method === 'Cash') {
                    set_flash('info', "Cash at Venue recorded (Ref: {$txnRef}). Present your booking receipt at the turf desk.");
                } else {
                    set_flash('success', "Payment successful (Ref: {$txnRef})! Your turf slot is confirmed.");
                }

                header('Location: booking-confirmation.php?booking_id=' . $bookingId);
                exit;
            } catch (Throwable $ex) {
                $conn->rollback();
                $errors[] = 'Payment processing error: ' . $ex->getMessage();
            }
        }
    }
}

$pageTitle = 'Payment Checkout (Simulation)';
$activePage = 'my-bookings';
require_once __DIR__ . '/includes/header.php';
?>

<section class="page-banner">
    <div class="container">
        <span class="eyebrow">Simulated Academic Payment Gateway</span>
        <h1>Complete Booking Payment</h1>
        <p>Booking Code: <strong><?= e($booking['booking_code']) ?></strong> &bull; Choose UPI, Cash at Venue, or Online Simulation.</p>
    </div>
</section>

<section class="section">
    <div class="container payment-layout">
        <div class="card">
            <div class="sim-notice">
                <strong>Academic Payment Simulation Notice:</strong> This payment interface simulates UPI, Cash, and Online payment workflows inside MySQL for academic demonstration. No real money is debited.
            </div>

            <?php if (!empty($errors)): ?>
                <div class="alert alert-danger" style="margin-top: 16px;">
                    <ul class="error-list">
                        <?php foreach ($errors as $err): ?>
                            <li><?= e($err) ?></li>
                        <?php endforeach; ?>
                    </ul>
                </div>
            <?php endif; ?>

            <form method="POST" action="payment.php?booking_id=<?= (int) $booking['id'] ?>" id="paymentForm" style="margin-top: 20px;">
                <?= csrf_field() ?>
                <input type="hidden" name="booking_id" value="<?= (int) $booking['id'] ?>">

                <div class="payment-tabs" role="tablist">
                    <label class="pay-tab <?= $selectedMethod === 'UPI' ? 'active' : '' ?>">
                        <input type="radio" name="payment_method" value="UPI" <?= $selectedMethod === 'UPI' ? 'checked' : '' ?>>
                        <strong>UPI Payment</strong>
                        <small>GPay / PhonePe / Paytm</small>
                    </label>
                    <label class="pay-tab <?= $selectedMethod === 'Online Simulation' ? 'active' : '' ?>">
                        <input type="radio" name="payment_method" value="Online Simulation" <?= $selectedMethod === 'Online Simulation' ? 'checked' : '' ?>>
                        <strong>Online Payment</strong>
                        <small>Card / NetBanking Sim</small>
                    </label>
                    <label class="pay-tab <?= $selectedMethod === 'Cash' ? 'active' : '' ?>">
                        <input type="radio" name="payment_method" value="Cash" <?= $selectedMethod === 'Cash' ? 'checked' : '' ?>>
                        <strong>Cash at Venue</strong>
                        <small>Pay on arrival</small>
                    </label>
                </div>

                <!-- UPI Panel -->
                <div class="pay-panel <?= $selectedMethod === 'UPI' ? 'active' : '' ?>" data-method="UPI">
                    <div class="upi-box">
                        <div class="sim-qr" aria-hidden="true">
                            <div class="sim-qr-grid"></div>
                            <span>SIMULATED UPI QR</span>
                        </div>
                        <div class="upi-fields">
                            <div class="form-group">
                                <label for="upi_id">Enter Your UPI ID</label>
                                <input type="text" id="upi_id" name="upi_id" class="form-control" value="<?= e($upiIdInput ?: 'player@oksbi') ?>" placeholder="yourname@oksbi">
                                <small class="muted-text">Quick fill:
                                    <button type="button" class="chip-btn js-upi-preset" data-upi="arjun@oksbi">@oksbi</button>
                                    <button type="button" class="chip-btn js-upi-preset" data-upi="player@ybl">@ybl</button>
                                    <button type="button" class="chip-btn js-upi-preset" data-upi="match@paytm">@paytm</button>
                                </small>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Online Simulation Panel -->
                <div class="pay-panel <?= $selectedMethod === 'Online Simulation' ? 'active' : '' ?>" data-method="Online Simulation">
                    <div class="form-row-2">
                        <div class="form-group">
                            <label for="card_holder">Card / Account Holder Name</label>
                            <input type="text" id="card_holder" name="card_holder" class="form-control" value="<?= e($booking['customer_name']) ?>">
                        </div>
                        <div class="form-group">
                            <label for="card_last4">Simulated Card Last 4 Digits</label>
                            <input type="text" id="card_last4" name="card_last4" class="form-control" value="4242" maxlength="4" pattern="\d{4}">
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="sim_outcome">Simulation Result (For Academic Testing)</label>
                        <select id="sim_outcome" name="sim_outcome" class="form-control">
                            <option value="success">Simulate Payment Success (Confirmed + Paid)</option>
                            <option value="failed">Simulate Payment Failure (Test Error Handling)</option>
                        </select>
                    </div>
                </div>

                <!-- Cash Panel -->
                <div class="pay-panel <?= $selectedMethod === 'Cash' ? 'active' : '' ?>" data-method="Cash">
                    <div class="cash-info-box">
                        <h3>Pay Cash at Turf Reception</h3>
                        <p>Your time slot will remain reserved with <strong>Pending Payment</strong> status. Pay <strong><?= e(format_currency($booking['total_amount'])) ?></strong> at the venue counter 15 minutes before kickoff so the administrator can verify and confirm your match.</p>
                    </div>
                </div>

                <div class="pay-submit-row">
                    <button type="submit" class="btn btn-primary btn-lg btn-block">
                        Complete <?= e(format_currency($booking['total_amount'])) ?> Payment
                    </button>
                </div>
            </form>
        </div>

        <aside class="card sticky-card summary-card">
            <span class="eyebrow">Order Details</span>
            <h3><?= e($booking['turf_name']) ?></h3>
            <p class="muted-text"><?= e($booking['location']) ?></p>

            <div class="summary-rows">
                <div class="summary-row">
                    <span>Booking Code</span>
                    <strong><?= e($booking['booking_code']) ?></strong>
                </div>
                <div class="summary-row">
                    <span>Date</span>
                    <strong><?= e(format_date_display($booking['booking_date'])) ?></strong>
                </div>
                <div class="summary-row">
                    <span>Time Slot</span>
                    <strong><?= e(format_time_12h($booking['start_time'])) ?> - <?= e(format_time_12h($booking['end_time'])) ?></strong>
                </div>
                <div class="summary-row">
                    <span>Duration</span>
                    <strong><?= (int) $booking['duration_hours'] ?> Hour<?= (int) $booking['duration_hours'] > 1 ? 's' : '' ?></strong>
                </div>
                <div class="summary-row">
                    <span>Current Payment Status</span>
                    <?= payment_status_badge($booking['payment_status']) ?>
                </div>
                <div class="summary-row summary-total">
                    <span>Payable Amount</span>
                    <strong><?= e(format_currency($booking['total_amount'])) ?></strong>
                </div>
            </div>

            <a href="my-bookings.php" class="btn btn-outline btn-block btn-sm" style="margin-top: 10px;">View My Bookings</a>
        </aside>
    </div>
</section>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
