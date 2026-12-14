<?php
/**
 * Search & Visit-by-Visit Chronological Checkup History + Print Report
 */

declare(strict_types=1);

require_once __DIR__ . '/config/db.php';
require_once __DIR__ . '/includes/auth.php';

require_login();

$user = current_user();
$role = current_role();

if (!has_permission('history_view_all') && !has_permission('history_view_own')) {
    http_response_code(403);
    set_flash('error', 'Access denied.');
    header('Location: dashboard.php');
    exit;
}

$pdo = get_db();
$isPatientRole = ($role === 'Patient');

$pageTitle = $isPatientRole ? 'My Checkup History' : 'Search & Visit History';
$pageSubtitle = $isPatientRole
    ? 'Complete chronological timeline of your checkups, vitals, and lab results'
    : 'Search by patient name or Patient ID to view chronological visits and printable reports';

$searchTerm = trim($_GET['q'] ?? '');
$selectedPatientId = trim($_GET['patient_id'] ?? '');
$orderDir = ($_GET['order'] ?? 'asc') === 'desc' ? 'DESC' : 'ASC';

// Enforce strict scoping for Patient role
if ($isPatientRole) {
    $selectedPatientId = (string) ($user['linked_patient_id'] ?? '');
}

$matchingPatients = [];
$selectedPatient = null;
$visits = [];
$testsByCheckup = [];

if (!$isPatientRole) {
    if ($searchTerm !== '') {
        $stmt = $pdo->prepare(
            'SELECT p.patient_id, p.name, p.date_of_birth, p.gender, p.phone,
                    TIMESTAMPDIFF(YEAR, p.date_of_birth, CURDATE()) AS age,
                    COUNT(c.checkup_id) AS visit_count
             FROM patient p
             LEFT JOIN checkup c ON c.patient_id = p.patient_id
             WHERE p.patient_id LIKE :q1 OR p.name LIKE :q2
             GROUP BY p.patient_id, p.name, p.date_of_birth, p.gender, p.phone
             ORDER BY p.name ASC'
        );
        $like = '%' . $searchTerm . '%';
        $stmt->execute(['q1' => $like, 'q2' => $like]);
        $matchingPatients = $stmt->fetchAll();

        // Auto-select if exact Patient ID match or single search result
        if ($selectedPatientId === '' && count($matchingPatients) === 1) {
            $selectedPatientId = $matchingPatients[0]['patient_id'];
        } else {
            foreach ($matchingPatients as $mp) {
                if (strcasecmp($mp['patient_id'], $searchTerm) === 0) {
                    $selectedPatientId = $mp['patient_id'];
                    break;
                }
            }
        }
    } elseif ($selectedPatientId === '') {
        // Show quick patient directory pills when no search entered yet
        $matchingPatients = $pdo->query(
            'SELECT p.patient_id, p.name, p.date_of_birth, p.gender, p.phone, p.username,
                    TIMESTAMPDIFF(YEAR, p.date_of_birth, CURDATE()) AS age,
                    COUNT(c.checkup_id) AS visit_count
             FROM patient p
             LEFT JOIN checkup c ON c.patient_id = p.patient_id
             GROUP BY p.patient_id, p.name, p.date_of_birth, p.gender, p.phone, p.username
             ORDER BY p.name ASC'
        )->fetchAll();
    }
}

if ($selectedPatientId !== '') {
    $pStmt = $pdo->prepare(
        'SELECT patient_id, name, date_of_birth, gender, phone, username, intake_notes,
                TIMESTAMPDIFF(YEAR, date_of_birth, CURDATE()) AS age
         FROM patient
         WHERE patient_id = :pid
         LIMIT 1'
    );
    $pStmt->execute(['pid' => $selectedPatientId]);
    $selectedPatient = $pStmt->fetch() ?: null;

    if ($selectedPatient) {
        $vStmt = $pdo->prepare(
            "SELECT c.*, d.name AS doctor_name, d.specialization, d.email AS doctor_email
             FROM checkup c
             JOIN doctor d ON d.doctor_id = c.doctor_id
             WHERE c.patient_id = :pid
             ORDER BY c.checkup_date {$orderDir}, c.checkup_id {$orderDir}"
        );
        $vStmt->execute(['pid' => $selectedPatient['patient_id']]);
        $visits = $vStmt->fetchAll();

        if (!empty($visits)) {
            $checkupIds = array_column($visits, 'checkup_id');
            $placeholders = implode(',', array_fill(0, count($checkupIds), '?'));
            $tStmt = $pdo->prepare(
                "SELECT * FROM test_result WHERE checkup_id IN ({$placeholders}) ORDER BY result_id ASC"
            );
            $tStmt->execute($checkupIds);
            while ($tr = $tStmt->fetch()) {
                $testsByCheckup[(int) $tr['checkup_id']][] = $tr;
            }
        }
    }
}

require_once __DIR__ . '/includes/header.php';
?>

<?php if (!$isPatientRole): ?>
    <section class="card no-print">
        <div class="card-header">
            <div>
                <h2 class="card-title">Search Patient Records</h2>
                <p class="card-subtitle">Enter a Patient Name (e.g., Aarav) or Patient ID (e.g., PAT-1001)</p>
            </div>
        </div>
        <div class="card-body">
            <form method="get" action="history.php" class="actions-row" style="gap:.75rem;">
                <input
                    type="text"
                    class="form-control"
                    name="q"
                    value="<?= e($searchTerm) ?>"
                    placeholder="Search by Patient Name or Patient ID..."
                    style="flex:1;min-width:220px;"
                >
                <button type="submit" class="btn btn-primary">Search History</button>
                <?php if ($searchTerm !== '' || $selectedPatientId !== ''): ?>
                    <a href="history.php" class="btn btn-outline">Clear</a>
                <?php endif; ?>
            </form>
        </div>
    </section>
<?php endif; ?>

<?php if (!$isPatientRole && !empty($matchingPatients) && !$selectedPatient): ?>
    <section class="card no-print">
        <div class="card-header">
            <div>
                <h2 class="card-title">
                    <?= $searchTerm !== '' ? 'Matching Patients (' . count($matchingPatients) . ')' : 'Select a Patient to Inspect History' ?>
                </h2>
            </div>
        </div>
        <div class="card-body" style="padding:0;">
            <div class="table-responsive">
                <table class="table">
                    <thead>
                    <tr>
                        <th>Patient ID</th>
                        <th>Name</th>
                        <th>Age / Gender</th>
                        <th>Phone</th>
                        <th>Visits</th>
                        <th>Action</th>
                    </tr>
                    </thead>
                    <tbody>
                    <?php foreach ($matchingPatients as $mp): ?>
                        <tr>
                            <td class="mono"><strong><?= e($mp['patient_id']) ?></strong></td>
                            <td><strong><?= e($mp['name']) ?></strong></td>
                            <td><?= e((string) $mp['age']) ?> yrs &middot; <?= e($mp['gender']) ?></td>
                            <td class="mono"><?= e($mp['phone']) ?></td>
                            <td><?= e((string) $mp['visit_count']) ?></td>
                            <td>
                                <a href="history.php?patient_id=<?= urlencode($mp['patient_id']) ?>" class="btn btn-primary btn-sm">
                                    View Timeline
                                </a>
                            </td>
                        </tr>
                    <?php endforeach; ?>
                    </tbody>
                </table>
            </div>
        </div>
    </section>
<?php elseif (!$isPatientRole && $searchTerm !== '' && empty($matchingPatients)): ?>
    <div class="alert alert-warning">
        <span>No patients found matching "<?= e($searchTerm) ?>". Check the Patient ID or spelling and try again.</span>
    </div>
<?php endif; ?>

<?php if ($selectedPatient): ?>
    <div class="print-only" style="margin-bottom:1rem;border-bottom:2px solid #0f766e;padding-bottom:.5rem;">
        <div style="display:flex;justify-content:space-between;align-items:baseline;">
            <strong style="font-size:1.2rem;color:#0f766e;">MediCare EHR — Clinical Checkup History Report</strong>
            <span style="font-size:.85rem;color:#475569;">Printed: <?= e(date('d M Y, H:i')) ?></span>
        </div>
    </div>

    <div class="patient-summary-banner">
        <div>
            <h2><?= e($selectedPatient['name']) ?></h2>
            <div class="patient-meta-pills">
                <span class="meta-pill mono">ID: <?= e($selectedPatient['patient_id']) ?></span>
                <?php if (!empty($selectedPatient['username'])): ?>
                    <span class="meta-pill mono">Login: @<?= e($selectedPatient['username']) ?></span>
                <?php endif; ?>
                <span class="meta-pill">DOB: <?= e(format_date($selectedPatient['date_of_birth'])) ?> (<?= e((string) $selectedPatient['age']) ?> yrs)</span>
                <span class="meta-pill"><?= e($selectedPatient['gender']) ?></span>
                <span class="meta-pill">Phone: <?= e($selectedPatient['phone']) ?></span>
                <span class="meta-pill">Total Visits: <?= count($visits) ?></span>
            </div>
        </div>
        <div class="actions-row no-print">
            <?php
            $toggleOrder = $orderDir === 'ASC' ? 'desc' : 'asc';
            $toggleLabel = $orderDir === 'ASC' ? 'Sort: Latest First' : 'Sort: Chronological';
            ?>
            <a href="history.php?patient_id=<?= urlencode($selectedPatient['patient_id']) ?>&amp;order=<?= $toggleOrder ?>" class="btn btn-outline" style="background:rgba(255,255,255,.15);color:#fff;border-color:rgba(255,255,255,.35);">
                <?= $toggleLabel ?>
            </a>
            <?php if ($isPatientRole): ?>
                <a href="patient_profile.php" class="btn btn-outline" style="background:rgba(255,255,255,.15);color:#fff;border-color:rgba(255,255,255,.35);">
                    Update Intake Notes
                </a>
            <?php elseif (has_permission('checkups_manage') || has_permission('checkups_book')): ?>
                <a href="checkups.php?patient_id=<?= urlencode($selectedPatient['patient_id']) ?>" class="btn btn-outline" style="background:rgba(255,255,255,.15);color:#fff;border-color:rgba(255,255,255,.35);">
                    <?= has_permission('checkups_manage') ? '+ Log Checkup' : '+ Book Checkup' ?>
                </a>
            <?php endif; ?>
            <button type="button" onclick="window.print()" class="btn btn-outline" style="background:#fff;color:var(--primary-dark);border:none;">
                Print Report
            </button>
        </div>
    </div>

    <div class="card">
        <div class="card-header">
            <div>
                <h2 class="card-title">Patient-Entered Intake &amp; Contact Details</h2>
                <p class="card-subtitle">Entered/updated by the patient or verified at front desk (visible to care team without patient password)</p>
            </div>
            <?php if ($isPatientRole): ?>
                <a href="patient_profile.php" class="btn btn-outline btn-sm no-print">Edit My Intake Details</a>
            <?php elseif (has_permission('patients_manage')): ?>
                <a href="patients.php?edit=<?= urlencode($selectedPatient['patient_id']) ?>" class="btn btn-outline btn-sm no-print">Verify Registration</a>
            <?php endif; ?>
        </div>
        <div class="card-body">
            <?= !empty($selectedPatient['intake_notes'])
                ? nl2br(e($selectedPatient['intake_notes']))
                : '<span style="color:var(--text-subtle);font-style:italic;">No self-entered intake notes recorded yet.</span>' ?>
        </div>
    </div>

    <?php if (empty($visits)): ?>
        <div class="card">
            <div class="card-body empty-state">
                No checkup visits have been recorded for <?= e($selectedPatient['name']) ?> yet.
            </div>
        </div>
    <?php else: ?>
        <?php
        $totalVisits = count($visits);
        foreach ($visits as $idx => $visit):
            $visitNum = $orderDir === 'ASC' ? ($idx + 1) : ($totalVisits - $idx);
            $attachedTests = $testsByCheckup[(int) $visit['checkup_id']] ?? [];
        ?>
            <article class="visit-card">
                <div class="visit-header">
                    <div>
                        <span class="badge badge-doctor">Visit #<?= e((string) $visitNum) ?></span>
                        <span class="mono" style="margin-left:.4rem;color:var(--text-subtle);">Checkup #<?= e((string) $visit['checkup_id']) ?></span>
                        <h3 style="margin:.35rem 0 .1rem;font-size:1.05rem;">
                            <?= e(format_date($visit['checkup_date'])) ?> &mdash; <?= e($visit['doctor_name']) ?>
                        </h3>
                        <div style="font-size:.83rem;color:var(--text-subtle);">
                            <?= e($visit['specialization']) ?> &middot; <?= e($visit['doctor_email']) ?>
                        </div>
                    </div>
                    <div style="text-align:right;">
                        <?php if (!empty($visit['next_visit_date'])): ?>
                            <div style="font-size:.76rem;color:var(--text-subtle);margin-bottom:.2rem;">Follow-Up Scheduled</div>
                            <span class="badge <?= $visit['next_visit_date'] >= date('Y-m-d') ? 'badge-upcoming' : 'badge-done' ?>">
                                <?= e(format_date($visit['next_visit_date'])) ?>
                            </span>
                        <?php else: ?>
                            <span class="badge badge-neutral">No Follow-Up Scheduled</span>
                        <?php endif; ?>
                    </div>
                </div>

                <div class="vitals-strip">
                    <div class="vital-box">
                        <div class="vital-label">Blood Pressure</div>
                        <div class="vital-value mono"><?= !empty($visit['blood_pressure']) ? e($visit['blood_pressure']) . ' mmHg' : 'Pending' ?></div>
                    </div>
                    <div class="vital-box">
                        <div class="vital-label">Weight</div>
                        <div class="vital-value"><?= $visit['weight_kg'] !== null ? e((string) $visit['weight_kg']) . ' kg' : 'Pending' ?></div>
                    </div>
                    <div class="vital-box">
                        <div class="vital-label">Lab Tests Attached</div>
                        <div class="vital-value"><?= count($attachedTests) ?></div>
                    </div>
                </div>

                <div style="margin-bottom:1rem;">
                    <div style="font-size:.78rem;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--text-subtle);margin-bottom:.25rem;">
                        Clinical Diagnosis &amp; Notes
                    </div>
                    <div style="background:var(--surface-muted);border:1px solid var(--border);border-radius:var(--radius-sm);padding:.75rem .9rem;">
                        <?= !empty($visit['diagnosis'])
                            ? nl2br(e($visit['diagnosis']))
                            : '<span style="color:var(--text-subtle);font-style:italic;">Checkup booked — awaiting doctor vitals and clinical diagnosis.</span>' ?>
                    </div>
                </div>

                <div>
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.45rem;">
                        <span style="font-size:.78rem;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--text-subtle);">
                            Attached Lab / Test Results
                        </span>
                        <div class="actions-row no-print" style="gap:.4rem;">
                            <?php if (has_permission('checkups_manage')): ?>
                                <a href="checkups.php?edit=<?= e((string) $visit['checkup_id']) ?>" class="btn btn-outline btn-sm">Edit Vitals</a>
                            <?php endif; ?>
                            <?php if (has_permission('tests_manage')): ?>
                                <a href="test_results.php?checkup_id=<?= e((string) $visit['checkup_id']) ?>" class="btn btn-secondary btn-sm">+ Add Lab Result</a>
                            <?php endif; ?>
                        </div>
                    </div>

                    <?php if (empty($attachedTests)): ?>
                        <div style="font-size:.86rem;color:var(--text-subtle);font-style:italic;">
                            No lab test results attached to this checkup.
                        </div>
                    <?php else: ?>
                        <div class="table-responsive">
                            <table class="table">
                                <thead>
                                <tr>
                                    <th>Result ID</th>
                                    <th>Test Name</th>
                                    <th>Result Value</th>
                                    <th>Unit</th>
                                </tr>
                                </thead>
                                <tbody>
                                <?php foreach ($attachedTests as $tr): ?>
                                    <tr>
                                        <td class="mono">#<?= e((string) $tr['result_id']) ?></td>
                                        <td><strong><?= e($tr['test_name']) ?></strong></td>
                                        <td class="mono"><strong><?= e($tr['result_value']) ?></strong></td>
                                        <td><?= e($tr['unit']) ?></td>
                                    </tr>
                                <?php endforeach; ?>
                                </tbody>
                            </table>
                        </div>
                    <?php endif; ?>
                </div>
            </article>
        <?php endforeach; ?>
    <?php endif; ?>
<?php endif; ?>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
