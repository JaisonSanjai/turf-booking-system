<?php
require_once __DIR__ . '/includes/auth.php';
$conn = db();

$search = trim((string) ($_GET['q'] ?? ''));
$locationFilter = trim((string) ($_GET['location'] ?? ''));
$maxPrice = isset($_GET['max_price']) && $_GET['max_price'] !== '' ? (float) $_GET['max_price'] : 0;
$includeMaintenance = isset($_GET['all']) && $_GET['all'] === '1';

// Load distinct locations for dropdown
$locRes = $conn->query("SELECT DISTINCT location FROM turfs ORDER BY location ASC");
$locations = $locRes->fetch_all(MYSQLI_ASSOC);

$sql = "SELECT * FROM turfs WHERE 1=1";
$types = '';
$params = [];

if (!$includeMaintenance) {
    $sql .= " AND status = 'available'";
}
if ($search !== '') {
    $sql .= " AND (turf_name LIKE ? OR location LIKE ? OR sport_type LIKE ? OR facilities LIKE ?)";
    $like = '%' . $search . '%';
    $types .= 'ssss';
    array_push($params, $like, $like, $like, $like);
}
if ($locationFilter !== '') {
    $sql .= " AND location = ?";
    $types .= 's';
    $params[] = $locationFilter;
}
if ($maxPrice > 0) {
    $sql .= " AND price_per_hour <= ?";
    $types .= 'd';
    $params[] = $maxPrice;
}
$sql .= " ORDER BY status ASC, id ASC";

$stmt = $conn->prepare($sql);
if ($types !== '') {
    $stmt->bind_param($types, ...$params);
}
$stmt->execute();
$turfs = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
$stmt->close();

$pageTitle = 'Available Turfs';
$activePage = 'turfs';
require_once __DIR__ . '/includes/header.php';
?>

<section class="page-banner">
    <div class="container">
        <span class="eyebrow">Explore Arenas</span>
        <h1>Browse &amp; Search Sports Turfs</h1>
        <p>Filter by venue name, area, sport type, or hourly rate and check instant slot availability.</p>
    </div>
</section>

<section class="section">
    <div class="container">
        <form method="GET" action="turfs.php" class="filter-bar card">
            <div class="filter-grid">
                <div class="form-group">
                    <label for="q">Search Turf / Sport / Facility</label>
                    <input type="text" id="q" name="q" class="form-control" value="<?= e($search) ?>" placeholder="e.g. Football, Box Cricket, Floodlights">
                </div>
                <div class="form-group">
                    <label for="location">Location</label>
                    <select id="location" name="location" class="form-control">
                        <option value="">All Locations</option>
                        <?php foreach ($locations as $loc): ?>
                            <option value="<?= e($loc['location']) ?>" <?= $locationFilter === $loc['location'] ? 'selected' : '' ?>>
                                <?= e($loc['location']) ?>
                            </option>
                        <?php endforeach; ?>
                    </select>
                </div>
                <div class="form-group">
                    <label for="max_price">Max Price / Hr (₹)</label>
                    <select id="max_price" name="max_price" class="form-control">
                        <option value="">Any Budget</option>
                        <option value="1000" <?= $maxPrice == 1000 ? 'selected' : '' ?>>Up to ₹1,000/hr</option>
                        <option value="1200" <?= $maxPrice == 1200 ? 'selected' : '' ?>>Up to ₹1,200/hr</option>
                        <option value="1500" <?= $maxPrice == 1500 ? 'selected' : '' ?>>Up to ₹1,500/hr</option>
                    </select>
                </div>
                <div class="filter-actions">
                    <button type="submit" class="btn btn-primary">Search Turfs</button>
                    <a href="turfs.php" class="btn btn-outline">Reset</a>
                </div>
            </div>
        </form>

        <div class="results-meta">
            <span>Showing <strong><?= count($turfs) ?></strong> turf<?= count($turfs) === 1 ? '' : 's' ?></span>
        </div>

        <?php if (empty($turfs)): ?>
            <div class="empty-state">
                <h3>No matching turfs found</h3>
                <p>Try clearing your search keyword or adjusting the budget filter.</p>
                <a href="turfs.php" class="btn btn-primary">Show All Turfs</a>
            </div>
        <?php else: ?>
            <div class="turf-grid">
                <?php foreach ($turfs as $turf): ?>
                    <?php $facilities = parse_facilities($turf['facilities']); ?>
                    <article class="turf-card">
                        <div class="turf-card-media">
                            <img src="<?= e(turf_image_url($turf['image_path'])) ?>" alt="<?= e($turf['turf_name']) ?>" loading="lazy">
                            <span class="sport-tag"><?= e($turf['sport_type']) ?></span>
                            <span class="price-pill"><?= e(format_currency($turf['price_per_hour'])) ?> <small>/hr</small></span>
                        </div>
                        <div class="turf-card-body">
                            <div class="turf-title-row">
                                <h3><?= e($turf['turf_name']) ?></h3>
                                <?php if ($turf['status'] === 'maintenance'): ?>
                                    <span class="badge badge-danger">Maintenance</span>
                                <?php else: ?>
                                    <span class="badge badge-success">Open</span>
                                <?php endif; ?>
                            </div>
                            <p class="turf-location">
                                <svg class="icon-inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                                <?= e($turf['location']) ?>
                            </p>
                            <p class="turf-specs-line"><?= e($turf['surface_type']) ?> &bull; <?= e($turf['dimensions']) ?></p>
                            <p class="turf-desc"><?= e(mb_strimwidth($turf['description'], 0, 120, '...')) ?></p>

                            <div class="facility-chips">
                                <?php foreach (array_slice($facilities, 0, 4) as $fac): ?>
                                    <span class="chip"><?= e($fac) ?></span>
                                <?php endforeach; ?>
                            </div>

                            <div class="turf-card-actions">
                                <a href="turf-details.php?id=<?= (int) $turf['id'] ?>" class="btn btn-outline btn-sm">View Details</a>
                                <?php if ($turf['status'] === 'available'): ?>
                                    <a href="booking.php?turf_id=<?= (int) $turf['id'] ?>" class="btn btn-primary btn-sm">Book Slot</a>
                                <?php else: ?>
                                    <button type="button" class="btn btn-outline btn-sm" disabled>Unavailable</button>
                                <?php endif; ?>
                            </div>
                        </div>
                    </article>
                <?php endforeach; ?>
            </div>
        <?php endif; ?>
    </div>
</section>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
