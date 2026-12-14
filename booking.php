<?php
require_once __DIR__ . '/includes/auth.php';
$user = require_user_login();
$conn = db();

// Load all available turfs
$turfsRes = $conn->query("SELECT * FROM turfs WHERE status = 'available' ORDER BY id ASC");
$turfs = $turfsRes->fetch_all(MYSQLI_ASSOC);

if (empty($turfs)) {
    set_flash('warning', 'No active turfs are currently available for booking.');
    header('Location: turfs.php');
    exit;
}

$turfById = [];
foreach ($turfs as $t) {
    $turfById[(int) $t['id']] = $t;
}

$selectedTurfId = isset($_REQUEST['turf_id']) && isset($turfById[(int) $_REQUEST['turf_id']])
    ? (int) $_REQUEST['turf_id']
    : (int) $turfs[0]['id'];

$selectedDate = trim((string) ($_REQUEST['date'] ?? date('Y-m-d')));
if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $selectedDate) || $selectedDate < date('Y-m-d')) {
    $selectedDate = date('Y-m-d');
}

$selectedDuration = isset($_REQUEST['duration']) ? max(1, min(4, (int) $_REQUEST['duration'])) : 1;
$selectedSlotId = isset($_REQUEST['slot_id']) ? (int) $_REQUEST['slot_id'] : 0;

$customerName = trim((string) ($_POST['customer_name'] ?? $user['full_name']));
$customerPhone = trim((string) ($_POST['customer_phone'] ?? $user['phone']));
$customerEmail = trim((string) ($_POST['customer_email'] ?? $user['email']));
$teamName = trim((string) ($_POST['team_name'] ?? ''));
$notes = trim((string) ($_POST['notes'] ?? ''));

$errors = [];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!verify_csrf()) {
        $errors[] = 'Invalid security token. Please reload the page and submit again.';
    } else {
        $postTurfId = (int) ($_POST['turf_id'] ?? 0);
        $postDate = trim((string) ($_POST['booking_date'] ?? ''));
        $postSlotId = (int) ($_POST['slot_id'] ?? 0);
        $postDuration = max(1, min(4, (int) ($_POST['duration_hours'] ?? 1)));

        $selectedTurfId = isset($turfById[$postTurfId]) ? $postTurfId : $selectedTurfId;
        $selectedDate = $postDate !== '' ? $postDate : $selectedDate;
        $selectedDuration = $postDuration;
        $selectedSlotId = $postSlotId;

        if ($postTurfId <= 0 || !isset($turfById[$postTurfId])) {
            $errors[] = 'Please select a valid available turf.';
        }
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $postDate) || strtotime($postDate) === false) {
            $errors[] = 'Please choose a valid booking date.';
        } elseif ($postDate < date('Y-m-d')) {
            $errors[] = 'Past dates cannot be booked.';
        } elseif ($postDate > date('Y-m-d', strtotime('+60 days'))) {
            $errors[] = 'Bookings can be made up to 60 days in advance.';
        }
        if ($postSlotId <= 0) {
            $errors[] = 'Please select an available time slot.';
        }
        if (mb_strlen($customerName) < 2) {
            $errors[] = 'Customer name must be at least 2 characters.';
        }
        if (!preg_match('/^[0-9+\-\s]{10,15}$/', $customerPhone)) {
            $errors[] = 'Please enter a valid 10-digit customer phone number.';
        }
        if (!filter_var($customerEmail, FILTER_VALIDATE_EMAIL)) {
            $errors[] = 'Please enter a valid customer email address.';
        }

        if (empty($errors)) {
            try {
                $conn->begin_transaction();

                // Lock turf row to validate price and status atomically
                $tLock = $conn->prepare('SELECT id, turf_name, price_per_hour, status FROM turfs WHERE id = ? FOR UPDATE');
                $tLock->bind_param('i', $postTurfId);
                $tLock->execute();
                $lockedTurf = $tLock->get_result()->fetch_assoc();
                $tLock->close();

                if (!$lockedTurf || $lockedTurf['status'] !== 'available') {
                    throw new RuntimeException('Selected turf is currently unavailable or under maintenance.');
                }

                // Lock selected base slot
                $sLock = $conn->prepare('SELECT id, start_time, end_time, is_active FROM turf_slots WHERE id = ? AND turf_id = ? FOR UPDATE');
                $sLock->bind_param('ii', $postSlotId, $postTurfId);
                $sLock->execute();
                $lockedSlot = $sLock->get_result()->fetch_assoc();
                $sLock->close();

                if (!$lockedSlot || (int) $lockedSlot['is_active'] !== 1) {
                    throw new RuntimeException('Selected time slot is inactive or does not belong to this turf.');
                }

                $startTime = $lockedSlot['start_time'];
                if ($postDate === date('Y-m-d') && $startTime <= date('H:i:s')) {
                    throw new RuntimeException('That time slot has already passed for today. Please select an upcoming slot.');
                }

                $startTs = strtotime('1970-01-01 ' . $startTime);
                $endTs = $startTs + ($postDuration * 3600);
                if (date('Y-m-d', $endTs) !== '1970-01-01') {
                    throw new RuntimeException('Booking duration exceeds daily operating hours.');
                }
                $endTime = date('H:i:s', $endTs);

                // Verify all consecutive hourly slots for the chosen duration are active
                if ($postDuration > 1) {
                    $chkSlot = $conn->prepare('SELECT id FROM turf_slots WHERE turf_id = ? AND start_time = ? AND is_active = 1 LIMIT 1');
                    for ($h = 0; $h < $postDuration; $h++) {
                        $stepStart = date('H:i:s', $startTs + ($h * 3600));
                        $chkSlot->bind_param('is', $postTurfId, $stepStart);
                        $chkSlot->execute();
                        if ($chkSlot->get_result()->num_rows === 0) {
                            $chkSlot->close();
                            throw new RuntimeException("Not enough consecutive open slots for a {$postDuration}-hour booking starting at " . format_time_12h($startTime) . '.');
                        }
                    }
                    $chkSlot->close();
                }

                // Lock & detect overlapping active bookings on same turf + date
                $overlapStmt = $conn->prepare("
                    SELECT id, booking_code
                    FROM bookings
                    WHERE turf_id = ?
                      AND booking_date = ?
                      AND booking_status IN ('Pending', 'Confirmed')
                      AND start_time < ?
                      AND end_time > ?
                    FOR UPDATE
                ");
                $overlapStmt->bind_param('isss', $postTurfId, $postDate, $endTime, $startTime);
                $overlapStmt->execute();
                $overlap = $overlapStmt->get_result()->fetch_assoc();
                $overlapStmt->close();

                if ($overlap) {
                    throw new RuntimeException('Double-booking blocked: This time slot (or an overlapping hour) was already reserved (' . $overlap['booking_code'] . '). Please choose another slot.');
                }

                $pricePerHour = (float) $lockedTurf['price_per_hour'];
                $totalAmount = $pricePerHour * $postDuration;
                $bookingCode = generate_booking_code($conn);

                $insStmt = $conn->prepare("
                    INSERT INTO bookings (
                        booking_code, user_id, turf_id, slot_id, booking_date,
                        start_time, end_time, duration_hours, customer_name,
                        customer_phone, customer_email, team_name, notes,
                        price_per_hour, total_amount, booking_status, payment_status, active_flag
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', 'Pending', 1)
                ");
                $userId = (int) $user['id'];
                $teamParam = $teamName !== '' ? $teamName : null;
                $notesParam = $notes !== '' ? $notes : null;
                $insStmt->bind_param(
                    'siiisssisssssdd',
                    $bookingCode,
                    $userId,
                    $postTurfId,
                    $postSlotId,
                    $postDate,
                    $startTime,
                    $endTime,
                    $postDuration,
                    $customerName,
                    $customerPhone,
                    $customerEmail,
                    $teamParam,
                    $notesParam,
                    $pricePerHour,
                    $totalAmount
                );
                $insStmt->execute();
                $newBookingId = $conn->insert_id;
                $insStmt->close();

                $conn->commit();

                set_flash('success', "Slot reserved ({$bookingCode})! Complete your payment below to confirm your match.");
                header('Location: payment.php?booking_id=' . $newBookingId);
                exit;
            } catch (mysqli_sql_exception $ex) {
                $conn->rollback();
                if ((int) $ex->getCode() === 1062) {
                    $errors[] = 'This slot was just booked by another player. Please select a different slot.';
                } else {
                    $errors[] = 'Booking could not be saved: ' . $ex->getMessage();
                }
            } catch (RuntimeException $ex) {
                $conn->rollback();
                $errors[] = $ex->getMessage();
            }
        }
    }
}

$activeTurf = $turfById[$selectedTurfId];
$slotData = get_real_time_slots($conn, $selectedTurfId, $selectedDate, $selectedDuration);
$estimatedTotal = (float) $activeTurf['price_per_hour'] * $selectedDuration;

$pageTitle = 'Book Turf Slot';
$activePage = 'booking';
require_once __DIR__ . '/includes/header.php';
?>

<section class="page-banner">
    <div class="container">
        <span class="eyebrow">Real-Time Reservation</span>
        <h1>Book Your Sports Turf</h1>
        <p>Select your arena, date, playing duration, and an available live slot. Total price updates automatically.</p>
    </div>
</section>

<section class="section">
    <div class="container">
        <?php if (!empty($errors)): ?>
            <div class="alert alert-danger" style="margin-bottom: 24px;">
                <ul class="error-list">
                    <?php foreach ($errors as $err): ?>
                        <li><?= e($err) ?></li>
                    <?php endforeach; ?>
                </ul>
            </div>
        <?php endif; ?>

        <form method="POST" action="booking.php" id="bookingForm" class="booking-layout" data-slots-api="<?= e(app_url('api/get-slots.php')) ?>">
            <?= csrf_field() ?>

            <div class="booking-main-col">
                <!-- Step 1: Turf, Date & Duration -->
                <div class="card">
                    <div class="step-heading">
                        <span class="step-badge">1</span>
                        <div>
                            <h2>Choose Turf, Date &amp; Duration</h2>
                            <p class="muted-text">Real-time MySQL slots refresh immediately when you change turf, date, or duration.</p>
                        </div>
                    </div>

                    <div class="form-group">
                        <label for="booking_turf_id">Select Turf Arena</label>
                        <select name="turf_id" id="booking_turf_id" class="form-control" required>
                            <?php foreach ($turfs as $t): ?>
                                <option value="<?= (int) $t['id'] ?>"
                                        data-price="<?= e((string) $t['price_per_hour']) ?>"
                                        data-name="<?= e($t['turf_name']) ?>"
                                        data-location="<?= e($t['location']) ?>"
                                        data-image="<?= e(turf_image_url($t['image_path'])) ?>"
                                        <?= (int) $t['id'] === $selectedTurfId ? 'selected' : '' ?>>
                                    <?= e($t['turf_name']) ?> — <?= e($t['location']) ?> (<?= e(format_currency($t['price_per_hour'])) ?>/hr)
                                </option>
                            <?php endforeach; ?>
                        </select>
                    </div>

                    <div class="form-row-2">
                        <div class="form-group">
                            <label for="booking_date">Booking Date</label>
                            <input type="date"
                                   name="booking_date"
                                   id="booking_date"
                                   class="form-control"
                                   value="<?= e($selectedDate) ?>"
                                   min="<?= e(date('Y-m-d')) ?>"
                                   max="<?= e(date('Y-m-d', strtotime('+60 days'))) ?>"
                                   required>
                        </div>
                        <div class="form-group">
                            <label for="duration_hours">Playing Duration</label>
                            <select name="duration_hours" id="duration_hours" class="form-control" required>
                                <?php for ($d = 1; $d <= 4; $d++): ?>
                                    <option value="<?= $d ?>" <?= $selectedDuration === $d ? 'selected' : '' ?>>
                                        <?= $d ?> Hour<?= $d > 1 ? 's' : '' ?>
                                    </option>
                                <?php endfor; ?>
                            </select>
                        </div>
                    </div>
                </div>

                <!-- Step 2: Real-Time Time Slots -->
                <div class="card">
                    <div class="card-header-inline">
                        <div class="step-heading">
                            <span class="step-badge">2</span>
                            <div>
                                <h2>Select Available Time Slot</h2>
                                <p class="muted-text">Green slots are open; red slots are already reserved in MySQL.</p>
                            </div>
                        </div>
                        <span class="live-dot-badge" id="slotSyncStatus">Live Synced</span>
                    </div>

                    <div class="slot-legend">
                        <span><i class="dot dot-available"></i> Available</span>
                        <span><i class="dot dot-selected"></i> Selected</span>
                        <span><i class="dot dot-booked"></i> Booked</span>
                        <span><i class="dot dot-past"></i> Unavailable / Passed</span>
                    </div>

                    <input type="hidden" name="slot_id" id="selected_slot_id" value="<?= (int) $selectedSlotId ?>">

                    <div id="slotSelectorGrid" class="slot-selector-grid">
                        <?php if (empty($slotData['slots'])): ?>
                            <div class="alert alert-warning">No active slots found for this turf.</div>
                        <?php else: ?>
                            <?php foreach ($slotData['slots'] as $slot): ?>
                                <?php
                                $isSelected = $slot['is_bookable'] && ((int) $slot['id'] === $selectedSlotId);
                                $cls = 'slot-btn slot-' . $slot['availability'] . ($isSelected ? ' is-selected' : '');
                                ?>
                                <button type="button"
                                        class="<?= e($cls) ?>"
                                        data-slot-id="<?= (int) $slot['id'] ?>"
                                        data-range-label="<?= e($slot['range_label']) ?>"
                                        <?= $slot['is_bookable'] ? '' : 'disabled' ?>
                                        title="<?= e($slot['reason']) ?>">
                                    <strong><?= e($slot['slot_label']) ?></strong>
                                    <span>
                                        <?php if ($slot['availability'] === 'available'): ?>
                                            Open (<?= e($slot['range_label']) ?>)
                                        <?php elseif ($slot['availability'] === 'booked'): ?>
                                            Booked
                                        <?php elseif ($slot['availability'] === 'past'): ?>
                                            Passed
                                        <?php elseif ($slot['availability'] === 'insufficient'): ?>
                                            Overlap / Closes
                                        <?php else: ?>
                                            Disabled
                                        <?php endif; ?>
                                    </span>
                                </button>
                            <?php endforeach; ?>
                        <?php endif; ?>
                    </div>
                </div>

                <!-- Step 3: Customer Details -->
                <div class="card">
                    <div class="step-heading">
                        <span class="step-badge">3</span>
                        <div>
                            <h2>Customer &amp; Match Details</h2>
                            <p class="muted-text">Confirm player contact information for your booking receipt.</p>
                        </div>
                    </div>

                    <div class="form-row-2">
                        <div class="form-group">
                            <label for="customer_name">Player / Contact Name</label>
                            <input type="text" id="customer_name" name="customer_name" class="form-control" value="<?= e($customerName) ?>" required>
                        </div>
                        <div class="form-group">
                            <label for="customer_phone">Phone Number</label>
                            <input type="tel" id="customer_phone" name="customer_phone" class="form-control" value="<?= e($customerPhone) ?>" required>
                        </div>
                    </div>

                    <div class="form-row-2">
                        <div class="form-group">
                            <label for="customer_email">Email Address</label>
                            <input type="email" id="customer_email" name="customer_email" class="form-control" value="<?= e($customerEmail) ?>" required>
                        </div>
                        <div class="form-group">
                            <label for="team_name">Team Name (Optional)</label>
                            <input type="text" id="team_name" name="team_name" class="form-control" value="<?= e($teamName) ?>" placeholder="e.g. Trichy Strikers">
                        </div>
                    </div>

                    <div class="form-group">
                        <label for="notes">Special Requests / Notes (Optional)</label>
                        <textarea id="notes" name="notes" rows="2" class="form-control" placeholder="Need extra bibs, football, or cricket stumps?"><?= e($notes) ?></textarea>
                    </div>
                </div>
            </div>

            <!-- Booking Summary Sidebar -->
            <aside class="booking-summary-col">
                <div class="card sticky-card summary-card">
                    <img id="summaryTurfImage" src="<?= e(turf_image_url($activeTurf['image_path'])) ?>" alt="<?= e($activeTurf['turf_name']) ?>" class="summary-thumb">
                    <span class="eyebrow">Booking Summary</span>
                    <h3 id="summaryTurfName"><?= e($activeTurf['turf_name']) ?></h3>
                    <p id="summaryTurfLocation" class="muted-text"><?= e($activeTurf['location']) ?></p>

                    <div class="summary-rows">
                        <div class="summary-row">
                            <span>Date</span>
                            <strong id="summaryDate"><?= e(format_date_display($selectedDate)) ?></strong>
                        </div>
                        <div class="summary-row">
                            <span>Selected Slot</span>
                            <strong id="summarySlotLabel">Select a slot</strong>
                        </div>
                        <div class="summary-row">
                            <span>Duration</span>
                            <strong id="summaryDuration"><?= $selectedDuration ?> Hour<?= $selectedDuration > 1 ? 's' : '' ?></strong>
                        </div>
                        <div class="summary-row">
                            <span>Price per Hour</span>
                            <strong id="summaryHourlyPrice"><?= e(format_currency($activeTurf['price_per_hour'])) ?></strong>
                        </div>
                        <div class="summary-row summary-total">
                            <span>Total Payable</span>
                            <strong id="summaryTotalAmount"><?= e(format_currency($estimatedTotal)) ?></strong>
                        </div>
                    </div>

                    <button type="submit" id="confirmBookingBtn" class="btn btn-primary btn-block btn-lg">
                        Confirm Booking &amp; Proceed to Pay
                    </button>
                    <p class="form-hint">Clicking confirm locks your slot in MySQL immediately and opens the payment options page.</p>
                </div>
            </aside>
        </form>
    </div>
</section>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
