<?php
define('APP_DEPTH', '../');
require_once __DIR__ . '/../includes/auth.php';
require_admin_login();
$conn = db();

// Handle POST Actions: Add, Edit, Delete Turf
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!verify_csrf()) {
        set_flash('danger', 'Security verification failed.');
        header('Location: manage-turfs.php');
        exit;
    }

    $action = (string) ($_POST['action'] ?? '');

    if ($action === 'delete_turf') {
        $turfId = (int) ($_POST['turf_id'] ?? 0);
        $del = $conn->prepare('DELETE FROM turfs WHERE id = ?');
        $del->bind_param('i', $turfId);
        $del->execute();
        $del->close();
        set_flash('success', 'Turf and its slots/bookings were deleted.');
        header('Location: manage-turfs.php');
        exit;
    }

    if ($action === 'save_turf') {
        $editId = (int) ($_POST['turf_id'] ?? 0);
        $turfName = trim((string) ($_POST['turf_name'] ?? ''));
        $sportType = trim((string) ($_POST['sport_type'] ?? 'Football / Box Cricket'));
        $location = trim((string) ($_POST['location'] ?? ''));
        $address = trim((string) ($_POST['address'] ?? ''));
        $description = trim((string) ($_POST['description'] ?? ''));
        $facilities = trim((string) ($_POST['facilities'] ?? ''));
        $surfaceType = trim((string) ($_POST['surface_type'] ?? 'FIFA Grade Artificial Grass'));
        $dimensions = trim((string) ($_POST['dimensions'] ?? '100 ft x 60 ft'));
        $pricePerHour = (float) ($_POST['price_per_hour'] ?? 0);
        $openTime = trim((string) ($_POST['open_time'] ?? '06:00')) . ':00';
        $closeTime = trim((string) ($_POST['close_time'] ?? '23:00')) . ':00';
        $openTime = substr($openTime, 0, 8);
        $closeTime = substr($closeTime, 0, 8);
        $status = ($_POST['status'] ?? 'available') === 'maintenance' ? 'maintenance' : 'available';

        if ($turfName === '' || $location === '' || $pricePerHour <= 0) {
            set_flash('danger', 'Turf name, location, and valid hourly price are required.');
            header('Location: manage-turfs.php' . ($editId > 0 ? '?edit=' . $editId : ''));
            exit;
        }
        if ($closeTime <= $openTime) {
            set_flash('danger', 'Closing time must be later than opening time.');
            header('Location: manage-turfs.php' . ($editId > 0 ? '?edit=' . $editId : ''));
            exit;
        }

        $upload = handle_turf_image_upload($_FILES['turf_image'] ?? []);
        if (!$upload['ok']) {
            set_flash('danger', $upload['error']);
            header('Location: manage-turfs.php' . ($editId > 0 ? '?edit=' . $editId : ''));
            exit;
        }

        if ($editId > 0) {
            // Keep existing image unless new file uploaded
            $curStmt = $conn->prepare('SELECT image_path FROM turfs WHERE id = ? LIMIT 1');
            $curStmt->bind_param('i', $editId);
            $curStmt->execute();
            $curRow = $curStmt->get_result()->fetch_assoc();
            $curStmt->close();

            $imagePath = $upload['path'] ?? ($curRow['image_path'] ?? 'assets/images/turf-1.jpg');

            $upd = $conn->prepare("
                UPDATE turfs
                SET turf_name = ?, sport_type = ?, location = ?, address = ?, description = ?,
                    facilities = ?, surface_type = ?, dimensions = ?, price_per_hour = ?,
                    image_path = ?, open_time = ?, close_time = ?, status = ?
                WHERE id = ?
            ");
            $upd->bind_param(
                'ssssssssdssssi',
                $turfName, $sportType, $location, $address, $description,
                $facilities, $surfaceType, $dimensions, $pricePerHour,
                $imagePath, $openTime, $closeTime, $status, $editId
            );
            $upd->execute();
            $upd->close();

            set_flash('success', "Updated turf \"{$turfName}\" successfully.");
        } else {
            $imagePath = $upload['path'] ?? 'assets/images/turf-1.jpg';
            $ins = $conn->prepare("
                INSERT INTO turfs (
                    turf_name, sport_type, location, address, description,
                    facilities, surface_type, dimensions, price_per_hour,
                    image_path, open_time, close_time, status
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ");
            $ins->bind_param(
                'ssssssssdssss',
                $turfName, $sportType, $location, $address, $description,
                $facilities, $surfaceType, $dimensions, $pricePerHour,
                $imagePath, $openTime, $closeTime, $status
            );
            $ins->execute();
            $newId = $conn->insert_id;
            $ins->close();

            $slotCount = generate_default_slots_for_turf($conn, $newId, $openTime, $closeTime);
            set_flash('success', "Added new turf \"{$turfName}\" with {$slotCount} hourly time slots.");
        }

        header('Location: manage-turfs.php');
        exit;
    }
}

$editTurf = null;
if (isset($_GET['edit'])) {
    $eid = (int) $_GET['edit'];
    $eStmt = $conn->prepare('SELECT * FROM turfs WHERE id = ? LIMIT 1');
    $eStmt->bind_param('i', $eid);
    $eStmt->execute();
    $editTurf = $eStmt->get_result()->fetch_assoc();
    $eStmt->close();
}

$turfsRes = $conn->query("
    SELECT t.*,
           (SELECT COUNT(*) FROM turf_slots s WHERE s.turf_id = t.id AND s.is_active = 1) AS active_slots,
           (SELECT COUNT(*) FROM bookings b WHERE b.turf_id = t.id) AS total_bookings
    FROM turfs t
    ORDER BY t.id DESC
");
$turfs = $turfsRes->fetch_all(MYSQLI_ASSOC);

$pageTitle = 'Manage Turfs';
$adminPage = 'turfs';
require_once __DIR__ . '/../includes/admin-header.php';
?>

<div class="admin-split">
    <!-- Add / Edit Turf Form -->
    <div class="card">
        <div class="card-header-inline">
            <h2><?= $editTurf ? 'Edit Turf Details' : 'Add New Turf' ?></h2>
            <?php if ($editTurf): ?>
                <a href="manage-turfs.php" class="btn btn-outline btn-xs">Cancel Edit</a>
            <?php endif; ?>
        </div>

        <form method="POST" action="manage-turfs.php" enctype="multipart/form-data" class="stack-form">
            <?= csrf_field() ?>
            <input type="hidden" name="action" value="save_turf">
            <input type="hidden" name="turf_id" value="<?= (int) ($editTurf['id'] ?? 0) ?>">

            <div class="form-row-2">
                <div class="form-group">
                    <label for="turf_name">Turf Name *</label>
                    <input type="text" id="turf_name" name="turf_name" class="form-control" value="<?= e($editTurf['turf_name'] ?? '') ?>" placeholder="e.g. Trichy Arena 7s" required>
                </div>
                <div class="form-group">
                    <label for="sport_type">Sport Type</label>
                    <input type="text" id="sport_type" name="sport_type" class="form-control" value="<?= e($editTurf['sport_type'] ?? 'Football / Box Cricket') ?>" required>
                </div>
            </div>

            <div class="form-row-2">
                <div class="form-group">
                    <label for="location">Area / Location *</label>
                    <input type="text" id="location" name="location" class="form-control" value="<?= e($editTurf['location'] ?? '') ?>" placeholder="e.g. Thillai Nagar, Tiruchirappalli" required>
                </div>
                <div class="form-group">
                    <label for="price_per_hour">Price Per Hour (₹) *</label>
                    <input type="number" step="0.01" min="100" id="price_per_hour" name="price_per_hour" class="form-control" value="<?= e((string) ($editTurf['price_per_hour'] ?? '1200')) ?>" required>
                </div>
            </div>

            <div class="form-group">
                <label for="address">Full Venue Address</label>
                <input type="text" id="address" name="address" class="form-control" value="<?= e($editTurf['address'] ?? '') ?>" placeholder="Street, landmark, city, pincode" required>
            </div>

            <div class="form-row-2">
                <div class="form-group">
                    <label for="surface_type">Surface Type</label>
                    <input type="text" id="surface_type" name="surface_type" class="form-control" value="<?= e($editTurf['surface_type'] ?? 'FIFA Grade Artificial Grass') ?>">
                </div>
                <div class="form-group">
                    <label for="dimensions">Dimensions</label>
                    <input type="text" id="dimensions" name="dimensions" class="form-control" value="<?= e($editTurf['dimensions'] ?? '100 ft x 60 ft') ?>">
                </div>
            </div>

            <div class="form-row-3">
                <div class="form-group">
                    <label for="open_time">Open Time</label>
                    <input type="time" id="open_time" name="open_time" class="form-control" value="<?= e(substr($editTurf['open_time'] ?? '06:00:00', 0, 5)) ?>" required>
                </div>
                <div class="form-group">
                    <label for="close_time">Close Time</label>
                    <input type="time" id="close_time" name="close_time" class="form-control" value="<?= e(substr($editTurf['close_time'] ?? '23:00:00', 0, 5)) ?>" required>
                </div>
                <div class="form-group">
                    <label for="status">Status</label>
                    <select id="status" name="status" class="form-control">
                        <option value="available" <?= ($editTurf['status'] ?? 'available') === 'available' ? 'selected' : '' ?>>Available</option>
                        <option value="maintenance" <?= ($editTurf['status'] ?? '') === 'maintenance' ? 'selected' : '' ?>>Maintenance</option>
                    </select>
                </div>
            </div>

            <div class="form-group">
                <label for="facilities">Facilities (comma-separated)</label>
                <input type="text" id="facilities" name="facilities" class="form-control" value="<?= e($editTurf['facilities'] ?? 'LED Floodlights, Drinking Water, Changing Room, Parking, First Aid') ?>">
            </div>

            <div class="form-group">
                <label for="description">Turf Description</label>
                <textarea id="description" name="description" rows="2" class="form-control" required><?= e($editTurf['description'] ?? '') ?></textarea>
            </div>

            <div class="form-group">
                <label for="turf_image">Upload Turf Image (JPG / PNG / WEBP, max 5MB)</label>
                <input type="file" id="turf_image" name="turf_image" class="form-control js-image-preview" accept=".jpg,.jpeg,.png,.webp" data-preview="turfImagePreview">
                <?php if ($editTurf): ?>
                    <img id="turfImagePreview" src="<?= e(turf_image_url($editTurf['image_path'], '../')) ?>" alt="Current turf image" class="upload-preview">
                <?php else: ?>
                    <img id="turfImagePreview" src="../assets/images/turf-1.jpg" alt="Default preview" class="upload-preview">
                <?php endif; ?>
            </div>

            <button type="submit" class="btn btn-primary btn-block">
                <?= $editTurf ? 'Save Turf Changes' : 'Add Turf & Generate Slots' ?>
            </button>
        </form>
    </div>

    <!-- All Turfs List -->
    <div class="card">
        <div class="card-header-inline">
            <h2>All Sports Turfs (<?= count($turfs) ?>)</h2>
        </div>

        <div class="table-responsive">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Turf</th>
                        <th>Price / Hr</th>
                        <th>Slots</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($turfs as $t): ?>
                        <tr>
                            <td>
                                <div class="table-turf-cell">
                                    <img src="<?= e(turf_image_url($t['image_path'], '../')) ?>" alt="<?= e($t['turf_name']) ?>" class="table-thumb">
                                    <div>
                                        <strong><?= e($t['turf_name']) ?></strong>
                                        <div class="muted-text"><?= e($t['location']) ?></div>
                                        <small class="muted-text"><?= e($t['sport_type']) ?> &bull; <?= (int) $t['total_bookings'] ?> bookings</small>
                                    </div>
                                </div>
                            </td>
                            <td><strong><?= e(format_currency($t['price_per_hour'])) ?></strong></td>
                            <td>
                                <a href="manage-slots.php?turf_id=<?= (int) $t['id'] ?>" class="btn btn-outline btn-xs">
                                    <?= (int) $t['active_slots'] ?> Slots
                                </a>
                            </td>
                            <td>
                                <?= $t['status'] === 'available'
                                    ? '<span class="badge badge-success">Available</span>'
                                    : '<span class="badge badge-danger">Maintenance</span>' ?>
                            </td>
                            <td class="table-actions">
                                <a href="manage-turfs.php?edit=<?= (int) $t['id'] ?>" class="btn btn-outline btn-xs">Edit</a>
                                <form method="POST" action="manage-turfs.php" class="inline-form" onsubmit="return confirm('Delete <?= e($t['turf_name']) ?> and all associated slots/bookings?');">
                                    <?= csrf_field() ?>
                                    <input type="hidden" name="action" value="delete_turf">
                                    <input type="hidden" name="turf_id" value="<?= (int) $t['id'] ?>">
                                    <button type="submit" class="btn btn-danger-outline btn-xs">Delete</button>
                                </form>
                            </td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    </div>
</div>

<?php require_once __DIR__ . '/../includes/admin-footer.php'; ?>
