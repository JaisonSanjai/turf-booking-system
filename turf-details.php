<?php
require_once __DIR__ . '/includes/auth.php';
$conn = db();

$turfId = isset($_GET['id']) ? (int) $_GET['id'] : 0;
$stmt = $conn->prepare('SELECT * FROM turfs WHERE id = ? LIMIT 1');
$stmt->bind_param('i', $turfId);
$stmt->execute();
$turf = $stmt->get_result()->fetch_assoc();
$stmt->close();

if (!$turf) {
    set_flash('warning', 'Requested turf was not found.');
    header('Location: turfs.php');
    exit;
}

$selectedDate = trim((string) ($_GET['date'] ?? date('Y-m-d')));
if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $selectedDate) || $selectedDate < date('Y-m-d')) {
    $selectedDate = date('Y-m-d');
}

$slotPayload = get_real_time_slots($conn, $turfId, $selectedDate, 1);
$facilities = parse_facilities($turf['facilities']);

$pageTitle = $turf['turf_name'];
$activePage = 'turfs';
require_once __DIR__ . '/includes/header.php';
?>

<section class="page-banner">
    <div class="container banner-flex">
        <div>
            <a href="turfs.php" class="back-link">&larr; Back to All Turfs</a>
            <h1><?= e($turf['turf_name']) ?></h1>
            <p><?= e($turf['location']) ?> &bull; <?= e($turf['sport_type']) ?></p>
        </div>
        <div class="banner-price-tag">
            <span>Hourly Rate</span>
            <strong><?= e(format_currency($turf['price_per_hour'])) ?></strong>
        </div>
    </div>
</section>

<section class="section">
    <div class="container turf-details-layout">
        <div class="turf-details-main">
            <div class="turf-hero-image-card">
                <img src="<?= e(turf_image_url($turf['image_path'])) ?>" alt="<?= e($turf['turf_name']) ?>">
                <span class="sport-tag"><?= e($turf['sport_type']) ?></span>
            </div>

            <div class="card">
                <h2>About This Arena</h2>
                <p><?= e($turf['description']) ?></p>

                <div class="spec-grid">
                    <div class="spec-item">
                        <span class="spec-label">Surface Type</span>
                        <strong><?= e($turf['surface_type']) ?></strong>
                    </div>
                    <div class="spec-item">
                        <span class="spec-label">Field Dimensions</span>
                        <strong><?= e($turf['dimensions']) ?></strong>
                    </div>
                    <div class="spec-item">
                        <span class="spec-label">Operating Hours</span>
                        <strong><?= e(format_time_12h($turf['open_time'])) ?> - <?= e(format_time_12h($turf['close_time'])) ?></strong>
                    </div>
                    <div class="spec-item">
                        <span class="spec-label">Venue Status</span>
                        <strong><?= $turf['status'] === 'available' ? 'Open for Booking' : 'Under Maintenance' ?></strong>
                    </div>
                </div>

                <h3>Full Address</h3>
                <p class="muted-text"><?= e($turf['address']) ?></p>

                <h3>Included Facilities</h3>
                <div class="facility-chips facility-chips-lg">
                    <?php foreach ($facilities as $fac): ?>
                        <span class="chip chip-emerald"><?= e($fac) ?></span>
                    <?php endforeach; ?>
                </div>
            </div>
        </div>

        <aside class="turf-details-sidebar">
            <div class="card sticky-card">
                <div class="card-header-inline">
                    <h2>Live Slot Availability</h2>
                    <span class="live-dot-badge">Real-Time</span>
                </div>
                <p class="muted-text">Pick a date below to see open hourly slots. Click any green slot to proceed to booking.</p>

                <div class="form-group">
                    <label for="preview_date">Select Date</label>
                    <input type="date"
                           id="preview_date"
                           class="form-control js-live-slot-preview"
                           data-turf-id="<?= (int) $turf['id'] ?>"
                           data-api-url="<?= e(app_url('api/get-slots.php')) ?>"
                           data-book-url="<?= e(app_url('booking.php')) ?>"
                           value="<?= e($selectedDate) ?>"
                           min="<?= e(date('Y-m-d')) ?>"
                           max="<?= e(date('Y-m-d', strtotime('+60 days'))) ?>">
                </div>

                <div class="slot-legend">
                    <span><i class="dot dot-available"></i> Available</span>
                    <span><i class="dot dot-booked"></i> Booked</span>
                    <span><i class="dot dot-past"></i> Passed</span>
                </div>

                <div id="previewSlotContainer" class="slot-preview-grid">
                    <?php if ($slotPayload['maintenance']): ?>
                        <div class="alert alert-danger">This turf is currently under maintenance.</div>
                    <?php elseif (empty($slotPayload['slots'])): ?>
                        <div class="alert alert-warning">No time slots configured for this turf.</div>
                    <?php else: ?>
                        <?php foreach ($slotPayload['slots'] as $slot): ?>
                            <?php if ($slot['is_bookable']): ?>
                                <a class="slot-chip slot-available"
                                   href="booking.php?turf_id=<?= (int) $turf['id'] ?>&date=<?= e($selectedDate) ?>&slot_id=<?= (int) $slot['id'] ?>">
                                    <span><?= e($slot['slot_label']) ?></span>
                                    <small>Available</small>
                                </a>
                            <?php else: ?>
                                <span class="slot-chip slot-<?= e($slot['availability']) ?>" title="<?= e($slot['reason']) ?>">
                                    <span><?= e($slot['slot_label']) ?></span>
                                    <small><?= $slot['availability'] === 'booked' ? 'Booked' : ($slot['availability'] === 'past' ? 'Passed' : 'Closed') ?></small>
                                </span>
                            <?php endif; ?>
                        <?php endforeach; ?>
                    <?php endif; ?>
                </div>

                <?php if ($turf['status'] === 'available'): ?>
                    <a href="booking.php?turf_id=<?= (int) $turf['id'] ?>&date=<?= e($selectedDate) ?>" class="btn btn-primary btn-block btn-lg" style="margin-top: 16px;">
                        Proceed to Full Booking
                    </a>
                <?php endif; ?>
            </div>
        </aside>
    </div>
</section>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
