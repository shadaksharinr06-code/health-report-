<?php
/**
 * Role-Aware Dashboard Overview
 */

declare(strict_types=1);

require_once __DIR__ . '/config/db.php';
require_once __DIR__ . '/includes/auth.php';

require_permission('dashboard');

$pdo = get_db();
$user = current_user();
$role = current_role();

$pageTitle = 'Dashboard';
$pageSubtitle = 'Clinical overview and quick actions for ' . $role;

if ($role === 'Patient') {
    $patientId = $user['linked_patient_id'] ?? '';

    $patientStmt = $pdo->prepare(
        'SELECT patient_id, name, date_of_birth, gender, phone, username, intake_notes,
                TIMESTAMPDIFF(YEAR, date_of_birth, CURDATE()) AS age
         FROM patient WHERE patient_id = :pid LIMIT 1'
    );
    $patientStmt->execute(['pid' => $patientId]);
    $patientProfile = $patientStmt->fetch();

    $visitsStmt = $pdo->prepare(
        'SELECT c.*, d.name AS doctor_name, d.specialization
         FROM checkup c
         JOIN doctor d ON d.doctor_id = c.doctor_id
         WHERE c.patient_id = :pid
         ORDER BY c.checkup_date DESC, c.checkup_id DESC'
    );
    $visitsStmt->execute(['pid' => $patientId]);
    $myVisits = $visitsStmt->fetchAll();

    $testCountStmt = $pdo->prepare(
        'SELECT COUNT(*)
         FROM test_result tr
         JOIN checkup c ON c.checkup_id = tr.checkup_id
         WHERE c.patient_id = :pid'
    );
    $testCountStmt->execute(['pid' => $patientId]);
    $myTestCount = (int) $testCountStmt->fetchColumn();

    $upcomingVisits = array_values(array_filter($myVisits, static function (array $v): bool {
        return !empty($v['next_visit_date']) && $v['next_visit_date'] >= date('Y-m-d');
    }));
    $latestVisit = $myVisits[0] ?? null;
} else {
    $totalPatients = (int) $pdo->query('SELECT COUNT(*) FROM patient')->fetchColumn();
    $totalCheckups = (int) $pdo->query('SELECT COUNT(*) FROM checkup')->fetchColumn();
    $upcomingCount = (int) $pdo->query(
        'SELECT COUNT(*) FROM checkup WHERE next_visit_date IS NOT NULL AND next_visit_date >= CURDATE()'
    )->fetchColumn();
    $totalTests = (int) $pdo->query('SELECT COUNT(*) FROM test_result')->fetchColumn();

    $upcomingFollowups = $pdo->query(
        'SELECT c.checkup_id, c.next_visit_date, c.diagnosis,
                p.patient_id, p.name AS patient_name, p.phone,
                TIMESTAMPDIFF(YEAR, p.date_of_birth, CURDATE()) AS age,
                d.name AS doctor_name, d.specialization
         FROM checkup c
         JOIN patient p ON p.patient_id = c.patient_id
         JOIN doctor d ON d.doctor_id = c.doctor_id
         WHERE c.next_visit_date IS NOT NULL AND c.next_visit_date >= CURDATE()
         ORDER BY c.next_visit_date ASC
         LIMIT 8'
    )->fetchAll();

    $recentCheckups = $pdo->query(
        'SELECT c.checkup_id, c.checkup_date, c.blood_pressure, c.weight_kg, c.diagnosis, c.next_visit_date,
                p.patient_id, p.name AS patient_name,
                d.name AS doctor_name
         FROM checkup c
         JOIN patient p ON p.patient_id = c.patient_id
         JOIN doctor d ON d.doctor_id = c.doctor_id
         ORDER BY c.checkup_date DESC, c.checkup_id DESC
         LIMIT 6'
    )->fetchAll();
}

require_once __DIR__ . '/includes/header.php';
?>

<?php if ($role === 'Patient'): ?>
    <?php if ($patientProfile): ?>
        <div class="patient-summary-banner">
            <div>
                <h2>Welcome, <?= e($patientProfile['name']) ?></h2>
                <div class="patient-meta-pills">
                    <span class="meta-pill mono">ID: <?= e($patientProfile['patient_id']) ?></span>
                    <span class="meta-pill">Age: <?= e((string) $patientProfile['age']) ?> yrs</span>
                    <span class="meta-pill"><?= e($patientProfile['gender']) ?></span>
                    <span class="meta-pill">Phone: <?= e($patientProfile['phone']) ?></span>
                </div>
            </div>
            <div class="actions-row">
                <a href="patient_profile.php" class="btn btn-outline" style="background:rgba(255,255,255,.15);color:#fff;border-color:rgba(255,255,255,.35);">
                    Update Phone &amp; Intake
                </a>
                <a href="history.php" class="btn btn-outline" style="background:#fff;color:var(--primary-dark);border:none;">
                    View Checkup History &amp; Print
                </a>
            </div>
        </div>
    <?php endif; ?>

    <div class="card">
        <div class="card-header">
            <div>
                <h2 class="card-title">My Intake Notes (Shared with Doctor &amp; Receptionist)</h2>
                <p class="card-subtitle">Keep your contact phone and symptoms/allergies up to date before your visit</p>
            </div>
            <a href="patient_profile.php" class="btn btn-primary btn-sm">Edit Profile &amp; Intake</a>
        </div>
        <div class="card-body">
            <?= !empty($patientProfile['intake_notes'])
                ? nl2br(e($patientProfile['intake_notes']))
                : '<span style="color:var(--text-subtle);font-style:italic;">No intake notes added yet. Click "Edit Profile &amp; Intake" to enter your symptoms or notes.</span>' ?>
        </div>
    </div>

    <div class="stats-grid">
        <div class="stat-card">
            <div>
                <div class="stat-label">My Checkups</div>
                <div class="stat-value"><?= count($myVisits) ?></div>
                <div class="stat-note">Total recorded visits</div>
            </div>
        </div>
        <div class="stat-card accent-blue">
            <div>
                <div class="stat-label">Latest Blood Pressure</div>
                <div class="stat-value"><?= $latestVisit ? e($latestVisit['blood_pressure']) : '—' ?></div>
                <div class="stat-note"><?= $latestVisit ? 'Recorded ' . e(format_date($latestVisit['checkup_date'])) : 'No visits yet' ?></div>
            </div>
        </div>
        <div class="stat-card accent-amber">
            <div>
                <div class="stat-label">Upcoming Follow-Ups</div>
                <div class="stat-value"><?= count($upcomingVisits) ?></div>
                <div class="stat-note"><?= !empty($upcomingVisits) ? 'Next: ' . e(format_date($upcomingVisits[0]['next_visit_date'])) : 'None scheduled' ?></div>
            </div>
        </div>
        <div class="stat-card accent-emerald">
            <div>
                <div class="stat-label">Lab Test Results</div>
                <div class="stat-value"><?= $myTestCount ?></div>
                <div class="stat-note">Diagnostic tests on file</div>
            </div>
        </div>
    </div>

    <div class="card">
        <div class="card-header">
            <div>
                <h2 class="card-title">My Recent Checkups</h2>
                <p class="card-subtitle">Read-only view of your personal clinical visits</p>
            </div>
            <a href="history.php" class="btn btn-primary btn-sm">Open Complete Timeline</a>
        </div>
        <div class="card-body">
            <?php if (empty($myVisits)): ?>
                <div class="empty-state">No checkup records are linked to your patient profile yet.</div>
            <?php else: ?>
                <div class="table-responsive">
                    <table class="table">
                        <thead>
                        <tr>
                            <th>Checkup ID</th>
                            <th>Date</th>
                            <th>Doctor</th>
                            <th>BP (mmHg)</th>
                            <th>Weight</th>
                            <th>Diagnosis</th>
                            <th>Next Visit</th>
                        </tr>
                        </thead>
                        <tbody>
                        <?php foreach ($myVisits as $v): ?>
                            <tr>
                                <td class="mono">#<?= e((string) $v['checkup_id']) ?></td>
                                <td><?= e(format_date($v['checkup_date'])) ?></td>
                                <td><?= e($v['doctor_name']) ?><br><small style="color:var(--text-subtle);"><?= e($v['specialization']) ?></small></td>
                                <td class="mono"><?= !empty($v['blood_pressure']) ? e($v['blood_pressure']) : 'Pending' ?></td>
                                <td><?= $v['weight_kg'] !== null ? e((string) $v['weight_kg']) . ' kg' : 'Pending' ?></td>
                                <td><?= !empty($v['diagnosis']) ? e($v['diagnosis']) : '<span class="badge badge-upcoming">Booked / Pending</span>' ?></td>
                                <td><?= e(format_date($v['next_visit_date'])) ?></td>
                            </tr>
                        <?php endforeach; ?>
                        </tbody>
                    </table>
                </div>
            <?php endif; ?>
        </div>
    </div>

<?php else: ?>
    <div class="stats-grid">
        <div class="stat-card">
            <div>
                <div class="stat-label">Registered Patients</div>
                <div class="stat-value"><?= $totalPatients ?></div>
                <div class="stat-note">Active patient records</div>
            </div>
            <div class="stat-icon" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
            </div>
        </div>

        <div class="stat-card accent-blue">
            <div>
                <div class="stat-label">Checkups Recorded</div>
                <div class="stat-value"><?= $totalCheckups ?></div>
                <div class="stat-note">Vitals &amp; clinical notes</div>
            </div>
            <div class="stat-icon" style="background:var(--accent-light);color:#0369a1;" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            </div>
        </div>

        <div class="stat-card accent-amber">
            <div>
                <div class="stat-label">Upcoming Follow-Ups</div>
                <div class="stat-value"><?= $upcomingCount ?></div>
                <div class="stat-note">Scheduled from today onward</div>
            </div>
            <div class="stat-icon" style="background:var(--warning-bg);color:var(--warning);" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            </div>
        </div>

        <div class="stat-card accent-emerald">
            <div>
                <div class="stat-label">Lab Test Results</div>
                <div class="stat-value"><?= $totalTests ?></div>
                <div class="stat-note">Diagnostic entries linked</div>
            </div>
            <div class="stat-icon" style="background:var(--success-bg);color:var(--success);" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 3h6"/><path d="M10 3v5.4l-5.8 8.6A2 2 0 0 0 5.8 20h12.4a2 2 0 0 0 1.6-3l-5.8-8.6V3"/></svg>
            </div>
        </div>
    </div>

    <div class="card">
        <div class="card-header">
            <div>
                <h2 class="card-title">Quick Actions</h2>
                <p class="card-subtitle">Actions available for your role (<?= e($role) ?>)</p>
            </div>
        </div>
        <div class="card-body">
            <div class="actions-row">
                <?php if (has_permission('patients_manage')): ?>
                    <a href="patients.php" class="btn btn-primary">+ Register New Patient</a>
                <?php elseif (has_permission('patients_view')): ?>
                    <a href="patients.php" class="btn btn-outline">View Patient Directory</a>
                <?php endif; ?>

                <?php if (has_permission('checkups_manage')): ?>
                    <a href="checkups.php" class="btn btn-secondary">+ Log Checkup &amp; Vitals</a>
                <?php elseif (has_permission('checkups_book')): ?>
                    <a href="checkups.php" class="btn btn-secondary">+ Book Patient Checkup</a>
                <?php elseif (has_permission('checkups_view')): ?>
                    <a href="checkups.php" class="btn btn-outline">View Checkup Records</a>
                <?php endif; ?>

                <?php if (has_permission('tests_manage')): ?>
                    <a href="test_results.php" class="btn btn-primary">+ Enter Lab Test Results</a>
                <?php elseif (has_permission('tests_view')): ?>
                    <a href="test_results.php" class="btn btn-outline">View Lab Results</a>
                <?php endif; ?>

                <?php if (has_permission('history_view_all')): ?>
                    <a href="history.php" class="btn btn-outline">Search Patient History &amp; Print</a>
                <?php endif; ?>

                <?php if (has_permission('doctors_manage')): ?>
                    <a href="doctors.php" class="btn btn-outline">Manage Doctors</a>
                <?php endif; ?>
            </div>
        </div>
    </div>

    <div class="grid-2">
        <section class="card">
            <div class="card-header">
                <div>
                    <h2 class="card-title">Upcoming Follow-Ups</h2>
                    <p class="card-subtitle">Patients with scheduled next visit dates</p>
                </div>
                <a href="history.php" class="btn btn-outline btn-sm">Search History</a>
            </div>
            <div class="card-body" style="padding:0;">
                <?php if (empty($upcomingFollowups)): ?>
                    <div class="empty-state">No upcoming follow-ups scheduled.</div>
                <?php else: ?>
                    <div class="table-responsive">
                        <table class="table">
                            <thead>
                            <tr>
                                <th>Next Visit</th>
                                <th>Patient</th>
                                <th>Doctor</th>
                                <th>Action</th>
                            </tr>
                            </thead>
                            <tbody>
                            <?php foreach ($upcomingFollowups as $row): ?>
                                <tr>
                                    <td>
                                        <span class="badge badge-upcoming"><?= e(format_date($row['next_visit_date'])) ?></span>
                                    </td>
                                    <td>
                                        <strong><?= e($row['patient_name']) ?></strong>
                                        <div class="mono" style="font-size:.76rem;color:var(--text-subtle);">
                                            <?= e($row['patient_id']) ?> &middot; <?= e((string) $row['age']) ?> yrs
                                        </div>
                                    </td>
                                    <td><?= e($row['doctor_name']) ?></td>
                                    <td>
                                        <a href="history.php?patient_id=<?= urlencode($row['patient_id']) ?>" class="btn btn-outline btn-sm">History</a>
                                    </td>
                                </tr>
                            <?php endforeach; ?>
                            </tbody>
                        </table>
                    </div>
                <?php endif; ?>
            </div>
        </section>

        <section class="card">
            <div class="card-header">
                <div>
                    <h2 class="card-title">Recent Checkups</h2>
                    <p class="card-subtitle">Latest clinical checkups recorded</p>
                </div>
                <a href="checkups.php" class="btn btn-outline btn-sm">View All</a>
            </div>
            <div class="card-body" style="padding:0;">
                <?php if (empty($recentCheckups)): ?>
                    <div class="empty-state">No checkups recorded yet.</div>
                <?php else: ?>
                    <div class="table-responsive">
                        <table class="table">
                            <thead>
                            <tr>
                                <th>Date</th>
                                <th>Patient</th>
                                <th>Vitals</th>
                                <th>Doctor</th>
                            </tr>
                            </thead>
                            <tbody>
                            <?php foreach ($recentCheckups as $c): ?>
                                <tr>
                                    <td>
                                        <strong><?= e(format_date($c['checkup_date'])) ?></strong>
                                        <div class="mono" style="font-size:.76rem;color:var(--text-subtle);">#<?= e((string) $c['checkup_id']) ?></div>
                                    </td>
                                    <td>
                                        <a href="history.php?patient_id=<?= urlencode($c['patient_id']) ?>">
                                            <strong><?= e($c['patient_name']) ?></strong>
                                        </a>
                                        <div class="mono" style="font-size:.76rem;color:var(--text-subtle);"><?= e($c['patient_id']) ?></div>
                                    </td>
                                    <td>
                                        <?php if (!empty($c['blood_pressure'])): ?>
                                            <span class="mono"><?= e($c['blood_pressure']) ?></span> mmHg<br>
                                            <small style="color:var(--text-subtle);"><?= e((string) $c['weight_kg']) ?> kg</small>
                                        <?php else: ?>
                                            <span class="badge badge-upcoming">Awaiting Vitals</span>
                                        <?php endif; ?>
                                    </td>
                                    <td><?= e($c['doctor_name']) ?></td>
                                </tr>
                            <?php endforeach; ?>
                            </tbody>
                        </table>
                    </div>
                <?php endif; ?>
            </div>
        </section>
    </div>
<?php endif; ?>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
