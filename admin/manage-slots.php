<?php
define('APP_DEPTH', '../');
require_once __DIR__ . '/../includes/auth.php';
require_admin_login();
$conn = db();

$turfs = $conn->query('SELECT id, turf_name, open_time, close_time FROM turfs ORDER BY id ASC')->fetch_all(MYSQLI_ASSOC);
$selectedTurfId = isset($_REQUEST['turf_id']) ? (int) $_REQUEST['turf_id'] : (!empty($turfs) ? (int) $turfs[0]['id'] : 0);

if ($_SERVER['REQUEST_METHOD'] === 'POST' && $selectedTurfId > 0) {
    if (!verify_csrf()) {
        set_flash('danger', 'Security verification failed.');
    } else {
        $action = (string) ($_POST['action'] ?? '');

        if ($action === 'toggle_slot') {
            $slotId = (int) ($_POST['slot_id'] ?? 0);
            $upd = $conn->prepare('UPDATE turf_slots SET is_active = IF(is_active = 1, 0, 1) WHERE id = ? AND turf_id = ?');
            $upd->bind_param('ii', $slotId, $selectedTurfId);
            $upd->execute();
            $upd->close();
            set_flash('success', 'Slot availability updated.');
        } elseif ($action === 'add_slot') {
            $startRaw = trim((string) ($_POST['start_time'] ?? ''));
            $endRaw = trim((string) ($_POST['end_time'] ?? ''));
            if ($startRaw !== '' && $endRaw !== '') {
                $sTime = substr($startRaw, 0, 5) . ':00';
                $eTime = substr($endRaw, 0, 5) . ':00';
                if ($eTime <= $sTime) {
                    set_flash('danger', 'End time must be after start time.');
                } else {
                    $label = format_time_12h($sTime) . ' - ' . format_time_12h($eTime);
                    $ins = $conn->prepare('INSERT IGNORE INTO turf_slots (turf_id, start_time, end_time, slot_label, is_active) VALUES (?, ?, ?, ?, 1)');
                    $ins->bind_param('isss', $selectedTurfId, $sTime, $eTime, $label);
                    $ins->execute();
                    $added = $ins->affected_rows;
                    $ins->close();
                    set_flash($added > 0 ? 'success' : 'warning', $added > 0 ? "Added slot {$label}." : 'That slot already exists for this turf.');
                }
            }
        } elseif ($action === 'generate_hourly') {
            $tStmt = $conn->prepare('SELECT open_time, close_time FROM turfs WHERE id = ? LIMIT 1');
            $tStmt->bind_param('i', $selectedTurfId);
            $tStmt->execute();
            $tRow = $tStmt->get_result()->fetch_assoc();
            $tStmt->close();
            if ($tRow) {
                $count = generate_default_slots_for_turf($conn, $selectedTurfId, $tRow['open_time'], $tRow['close_time']);
                set_flash('success', "Generated {$count} missing hourly slots.");
            }
        } elseif ($action === 'delete_slot') {
            $slotId = (int) ($_POST['slot_id'] ?? 0);
            $chk = $conn->prepare("SELECT COUNT(*) AS cnt FROM bookings WHERE slot_id = ? AND booking_status IN ('Pending','Confirmed')");
            $chk->bind_param('i', $slotId);
            $chk->execute();
            $activeCnt = (int) ($chk->get_result()->fetch_assoc()['cnt'] ?? 0);
            $chk->close();

            if ($activeCnt > 0) {
                set_flash('danger', 'Cannot delete a slot that has active bookings. Disable it instead.');
            } else {
                $del = $conn->prepare('DELETE FROM turf_slots WHERE id = ? AND turf_id = ?');
                $del->bind_param('ii', $slotId, $selectedTurfId);
                $del->execute();
                $del->close();
                set_flash('success', 'Time slot deleted.');
            }
        }
    }
    header('Location: manage-slots.php?turf_id=' . $selectedTurfId);
    exit;
}

$slots = [];
if ($selectedTurfId > 0) {
    $sStmt = $conn->prepare("
        SELECT s.*,
               (SELECT COUNT(*) FROM bookings b WHERE b.slot_id = s.id AND b.booking_status IN ('Pending','Confirmed')) AS active_bookings
        FROM turf_slots s
        WHERE s.turf_id = ?
        ORDER BY s.start_time ASC
    ");
    $sStmt->bind_param('i', $selectedTurfId);
    $sStmt->execute();
    $slots = $sStmt->get_result()->fetch_all(MYSQLI_ASSOC);
    $sStmt->close();
}

$pageTitle = 'Manage Time Slots';
$adminPage = 'slots';
require_once __DIR__ . '/../includes/admin-header.php';
?>

<div class="card" style="margin-bottom: 24px;">
    <form method="GET" action="manage-slots.php" class="inline-filter-row">
        <div class="form-group" style="flex: 1; margin-bottom: 0;">
            <label for="slot_turf_select">Select Turf to Manage Slots</label>
            <select id="slot_turf_select" name="turf_id" class="form-control" onchange="this.form.submit()">
                <?php foreach ($turfs as $t): ?>
                    <option value="<?= (int) $t['id'] ?>" <?= (int) $t['id'] === $selectedTurfId ? 'selected' : '' ?>>
                        <?= e($t['turf_name']) ?> (<?= e(format_time_12h($t['open_time'])) ?> - <?= e(format_time_12h($t['close_time'])) ?>)
                    </option>
                <?php endforeach; ?>
            </select>
        </div>
        <noscript><button type="submit" class="btn btn-primary">Load Slots</button></noscript>
    </form>
</div>

<div class="admin-split">
    <div class="card">
        <h2>Add Custom Slot</h2>
        <form method="POST" action="manage-slots.php" class="stack-form">
            <?= csrf_field() ?>
            <input type="hidden" name="action" value="add_slot">
            <input type="hidden" name="turf_id" value="<?= (int) $selectedTurfId ?>">

            <div class="form-row-2">
                <div class="form-group">
                    <label for="start_time">Start Time</label>
                    <input type="time" id="start_time" name="start_time" class="form-control" required>
                </div>
                <div class="form-group">
                    <label for="end_time">End Time</label>
                    <input type="time" id="end_time" name="end_time" class="form-control" required>
                </div>
            </div>
            <button type="submit" class="btn btn-primary btn-block">Add Time Slot</button>
        </form>

        <hr class="divider">

        <form method="POST" action="manage-slots.php">
            <?= csrf_field() ?>
            <input type="hidden" name="action" value="generate_hourly">
            <input type="hidden" name="turf_id" value="<?= (int) $selectedTurfId ?>">
            <button type="submit" class="btn btn-outline btn-block">Auto-Generate Missing Hourly Slots</button>
        </form>
    </div>

    <div class="card">
        <h2>Configured Slots (<?= count($slots) ?>)</h2>
        <?php if (empty($slots)): ?>
            <div class="empty-state-compact"><p>No slots found for this turf.</p></div>
        <?php else: ?>
            <div class="table-responsive">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Slot Label</th>
                            <th>Active Bookings</th>
                            <th>State</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        <?php foreach ($slots as $slot): ?>
                            <tr>
                                <td><strong><?= e($slot['slot_label']) ?></strong></td>
                                <td><?= (int) $slot['active_bookings'] ?></td>
                                <td>
                                    <?= (int) $slot['is_active'] === 1
                                        ? '<span class="badge badge-success">Active</span>'
                                        : '<span class="badge badge-danger">Disabled</span>' ?>
                                </td>
                                <td class="table-actions">
                                    <form method="POST" action="manage-slots.php" class="inline-form">
                                        <?= csrf_field() ?>
                                        <input type="hidden" name="action" value="toggle_slot">
                                        <input type="hidden" name="turf_id" value="<?= (int) $selectedTurfId ?>">
                                        <input type="hidden" name="slot_id" value="<?= (int) $slot['id'] ?>">
                                        <button type="submit" class="btn btn-outline btn-xs">
                                            <?= (int) $slot['is_active'] === 1 ? 'Disable' : 'Enable' ?>
                                        </button>
                                    </form>
                                    <form method="POST" action="manage-slots.php" class="inline-form" onsubmit="return confirm('Delete slot <?= e($slot['slot_label']) ?>?');">
                                        <?= csrf_field() ?>
                                        <input type="hidden" name="action" value="delete_slot">
                                        <input type="hidden" name="turf_id" value="<?= (int) $selectedTurfId ?>">
                                        <input type="hidden" name="slot_id" value="<?= (int) $slot['id'] ?>">
                                        <button type="submit" class="btn btn-danger-outline btn-xs">Delete</button>
                                    </form>
                                </td>
                            </tr>
                        <?php endforeach; ?>
                    </tbody>
                </table>
            </div>
        <?php endif; ?>
    </div>
</div>

<?php require_once __DIR__ . '/../includes/admin-footer.php'; ?>
