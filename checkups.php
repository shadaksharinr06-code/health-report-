<?php
/**
 * Checkup Booking (Receptionist) & Clinical Vitals / Diagnosis Entry (Doctor / Admin)
 */

declare(strict_types=1);

require_once __DIR__ . '/config/db.php';
require_once __DIR__ . '/includes/auth.php';

require_permission('checkups_view');

$pdo = get_db();
$user = current_user();
$canClinical = has_permission('checkups_manage');
$canBook = has_permission('checkups_book');
$canForm = $canClinical || $canBook;
$isBookOnly = $canBook && !$canClinical;
$canAddTests = has_permission('tests_manage');

$pageTitle = $canClinical ? 'Checkup & Vitals Entry' : ($isBookOnly ? 'Book & View Checkups' : 'Checkup Records');
$pageSubtitle = $isBookOnly
    ? 'Schedule patient checkups and review patient-entered intake details'
    : 'Review patient intake details, record vitals, clinical diagnosis, and follow-up dates';

$errors = [];
$editCheckup = null;

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!$canForm) {
        http_response_code(403);
        set_flash('error', 'Your current role cannot book or edit checkups.');
        header('Location: checkups.php');
        exit;
    }

    verify_csrf();
    $action = $_POST['action'] ?? 'create';
    $checkupId = (int) ($_POST['checkup_id'] ?? 0);

    $patientId = trim($_POST['patient_id'] ?? '');
    $doctorId = trim($_POST['doctor_id'] ?? '');
    $checkupDate = trim($_POST['checkup_date'] ?? '');
    $nextVisitDate = trim($_POST['next_visit_date'] ?? '');

    if ($patientId === '') {
        $errors[] = 'Please select a patient.';
    }
    if ($doctorId === '') {
        $errors[] = 'Please select an attending doctor.';
    }

    if ($isBookOnly) {
        if ($checkupDate === '') {
            $errors[] = 'Checkup / appointment date is required.';
        }
        if ($nextVisitDate !== '' && $checkupDate !== '' && $nextVisitDate < $checkupDate) {
            $errors[] = 'Next visit date cannot be earlier than the checkup date.';
        }
        if (empty($errors)) {
            $stmt = $pdo->prepare(
                'INSERT INTO checkup (patient_id, doctor_id, checkup_date, blood_pressure, weight_kg, diagnosis, next_visit_date)
                 VALUES (:pid, :did, :cdate, NULL, NULL, NULL, :nvdate)'
            );
            $stmt->execute([
                'pid'    => $patientId,
                'did'    => $doctorId,
                'cdate'  => $checkupDate,
                'nvdate' => $nextVisitDate !== '' ? $nextVisitDate : null,
            ]);
            $newId = (int) $pdo->lastInsertId();
            set_flash('success', 'Checkup #' . $newId . ' booked for patient ' . $patientId . ' (awaiting doctor vitals & diagnosis).');
            header('Location: checkups.php');
            exit;
        }
    } else {
        $bpRaw = trim($_POST['blood_pressure'] ?? '');
        $weightRaw = trim($_POST['weight_kg'] ?? '');
        $diagnosis = trim($_POST['diagnosis'] ?? '');

        if ($checkupDate === '' || $checkupDate > date('Y-m-d')) {
            $errors[] = 'Checkup date is required and cannot be in the future.';
        }

        if (!preg_match('/^(\d{2,3})\s*\/\s*(\d{2,3})$/', $bpRaw, $bpMatch)) {
            $errors[] = 'Blood pressure must be in Systolic/Diastolic format (e.g., 120/80).';
        } else {
            $sys = (int) $bpMatch[1];
            $dia = (int) $bpMatch[2];
            if ($sys < 60 || $sys > 260 || $dia < 35 || $dia > 160 || $sys <= $dia) {
                $errors[] = 'Blood pressure values must be realistic (60–260 / 35–160 mmHg) with systolic > diastolic.';
            } else {
                $bpRaw = $sys . '/' . $dia;
            }
        }

        if (!is_numeric($weightRaw) || (float) $weightRaw <= 0 || (float) $weightRaw > 350) {
            $errors[] = 'Weight must be a positive value between 0.5 and 350 kg.';
        }

        if (mb_strlen($diagnosis) < 4) {
            $errors[] = 'Please provide a clinical diagnosis (at least 4 characters).';
        }

        if ($nextVisitDate !== '' && $checkupDate !== '' && $nextVisitDate < $checkupDate) {
            $errors[] = 'Next visit date cannot be earlier than the checkup date.';
        }

        if (empty($errors)) {
            $nextVisitParam = $nextVisitDate !== '' ? $nextVisitDate : null;

            if ($action === 'create') {
                $stmt = $pdo->prepare(
                    'INSERT INTO checkup (patient_id, doctor_id, checkup_date, blood_pressure, weight_kg, diagnosis, next_visit_date)
                     VALUES (:pid, :did, :cdate, :bp, :wt, :diag, :nvdate)'
                );
                $stmt->execute([
                    'pid'    => $patientId,
                    'did'    => $doctorId,
                    'cdate'  => $checkupDate,
                    'bp'     => $bpRaw,
                    'wt'     => round((float) $weightRaw, 2),
                    'diag'   => $diagnosis,
                    'nvdate' => $nextVisitParam,
                ]);
                $newId = (int) $pdo->lastInsertId();
                set_flash('success', 'Checkup #' . $newId . ' recorded for patient ' . $patientId . '.');
                header('Location: checkups.php');
                exit;
            } elseif ($action === 'update' && $checkupId > 0) {
                $stmt = $pdo->prepare(
                    'UPDATE checkup
                     SET patient_id = :pid, doctor_id = :did, checkup_date = :cdate,
                         blood_pressure = :bp, weight_kg = :wt, diagnosis = :diag, next_visit_date = :nvdate
                     WHERE checkup_id = :cid'
                );
                $stmt->execute([
                    'pid'    => $patientId,
                    'did'    => $doctorId,
                    'cdate'  => $checkupDate,
                    'bp'     => $bpRaw,
                    'wt'     => round((float) $weightRaw, 2),
                    'diag'   => $diagnosis,
                    'nvdate' => $nextVisitParam,
                    'cid'    => $checkupId,
                ]);
                set_flash('success', 'Checkup #' . $checkupId . ' updated with vitals & diagnosis.');
                header('Location: checkups.php');
                exit;
            }
        }

        if (!empty($errors) && $action === 'update') {
            $editCheckup = [
                'checkup_id'      => $checkupId,
                'patient_id'      => $patientId,
                'doctor_id'       => $doctorId,
                'checkup_date'    => $checkupDate,
                'blood_pressure'  => $bpRaw,
                'weight_kg'       => $weightRaw,
                'diagnosis'       => $diagnosis,
                'next_visit_date' => $nextVisitDate,
            ];
        }
    }
}

if ($canClinical && $editCheckup === null && isset($_GET['edit'])) {
    $editId = (int) $_GET['edit'];
    $stmt = $pdo->prepare('SELECT * FROM checkup WHERE checkup_id = :cid LIMIT 1');
    $stmt->execute(['cid' => $editId]);
    $editCheckup = $stmt->fetch() ?: null;
}

$patientsList = $pdo->query(
    'SELECT patient_id, name, phone, gender, intake_notes,
            TIMESTAMPDIFF(YEAR, date_of_birth, CURDATE()) AS age
     FROM patient ORDER BY name ASC'
)->fetchAll();

$doctorsList = $pdo->query('SELECT doctor_id, name, specialization FROM doctor ORDER BY name ASC')->fetchAll();

$checkups = $pdo->query(
    'SELECT c.*, p.name AS patient_name, p.intake_notes,
            TIMESTAMPDIFF(YEAR, p.date_of_birth, CURDATE()) AS patient_age,
            d.name AS doctor_name, d.specialization,
            (SELECT COUNT(*) FROM test_result tr WHERE tr.checkup_id = c.checkup_id) AS test_count
     FROM checkup c
     JOIN patient p ON p.patient_id = c.patient_id
     JOIN doctor d ON d.doctor_id = c.doctor_id
     ORDER BY c.checkup_date DESC, c.checkup_id DESC'
)->fetchAll();

$defaultDoctorId = $user['linked_doctor_id'] ?? '';
$formValues = $editCheckup ?? [
    'checkup_id'      => 0,
    'patient_id'      => $_POST['patient_id'] ?? ($_GET['patient_id'] ?? ''),
    'doctor_id'       => $_POST['doctor_id'] ?? $defaultDoctorId,
    'checkup_date'    => $_POST['checkup_date'] ?? date('Y-m-d'),
    'blood_pressure'  => $_POST['blood_pressure'] ?? '',
    'weight_kg'       => $_POST['weight_kg'] ?? '',
    'diagnosis'       => $_POST['diagnosis'] ?? '',
    'next_visit_date' => $_POST['next_visit_date'] ?? '',
];

require_once __DIR__ . '/includes/header.php';
?>

<?php if (!empty($errors)): ?>
    <div class="alert alert-error" role="alert">
        <div>
            <strong>Please review the checkup entry:</strong>
            <ul style="margin:.35rem 0 0 1.1rem;padding:0;">
                <?php foreach ($errors as $err): ?>
                    <li><?= e($err) ?></li>
                <?php endforeach; ?>
            </ul>
        </div>
    </div>
<?php endif; ?>

<div class="<?= $canForm ? 'grid-sidebar-form' : '' ?>">
    <?php if ($canForm): ?>
        <section class="card">
            <div class="card-header">
                <div>
                    <h2 class="card-title">
                        <?= $isBookOnly
                            ? 'Book Patient Checkup'
                            : ($editCheckup ? 'Record / Edit Checkup #' . e((string) $editCheckup['checkup_id']) : 'Log Checkup & Vitals') ?>
                    </h2>
                    <p class="card-subtitle">
                        <?= $isBookOnly
                            ? 'Schedule a visit for a registered patient (Doctor completes vitals)'
                            : 'Review patient intake details, vitals &amp; clinical diagnosis' ?>
                    </p>
                </div>
                <?php if ($editCheckup): ?>
                    <a href="checkups.php" class="btn btn-outline btn-sm">Cancel</a>
                <?php endif; ?>
            </div>
            <div class="card-body">
                <form method="post" action="checkups.php" id="checkupForm" data-mode="<?= $isBookOnly ? 'book' : 'clinical' ?>" novalidate>
                    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                    <input type="hidden" name="action" value="<?= $editCheckup ? 'update' : 'create' ?>">
                    <?php if ($editCheckup): ?>
                        <input type="hidden" name="checkup_id" value="<?= e((string) $editCheckup['checkup_id']) ?>">
                    <?php endif; ?>

                    <div class="form-group">
                        <label class="form-label" for="patient_id">Patient <span class="required-star">*</span></label>
                        <select class="form-control" id="patient_id" name="patient_id" required>
                            <option value="">-- Select Patient --</option>
                            <?php foreach ($patientsList as $pt): ?>
                                <option
                                    value="<?= e($pt['patient_id']) ?>"
                                    data-intake="<?= e($pt['intake_notes'] ?? '') ?>"
                                    data-phone="<?= e($pt['phone']) ?>"
                                    <?= $formValues['patient_id'] === $pt['patient_id'] ? 'selected' : '' ?>
                                >
                                    <?= e($pt['name']) ?> (<?= e($pt['patient_id']) ?> &middot; <?= e((string) $pt['age']) ?> yrs)
                                </option>
                            <?php endforeach; ?>
                        </select>
                    </div>

                    <div class="form-group" id="patientIntakePreviewBox" style="display:none;">
                        <div style="background:var(--accent-light);border:1px solid #bae6fd;border-radius:var(--radius-sm);padding:.75rem .9rem;font-size:.85rem;color:#0c4a6e;">
                            <div style="font-weight:700;margin-bottom:.25rem;">Patient-Entered Intake Details</div>
                            <div id="patientIntakePreviewText"></div>
                        </div>
                    </div>

                    <div class="form-group">
                        <label class="form-label" for="doctor_id">Attending Doctor <span class="required-star">*</span></label>
                        <select class="form-control" id="doctor_id" name="doctor_id" required>
                            <option value="">-- Select Doctor --</option>
                            <?php foreach ($doctorsList as $doc): ?>
                                <option value="<?= e($doc['doctor_id']) ?>" <?= $formValues['doctor_id'] === $doc['doctor_id'] ? 'selected' : '' ?>>
                                    <?= e($doc['name']) ?> (<?= e($doc['specialization']) ?>)
                                </option>
                            <?php endforeach; ?>
                        </select>
                    </div>

                    <div class="form-grid">
                        <div class="form-group">
                            <label class="form-label" for="checkup_date"><?= $isBookOnly ? 'Appointment Date' : 'Checkup Date' ?> <span class="required-star">*</span></label>
                            <input
                                type="date"
                                class="form-control"
                                id="checkup_date"
                                name="checkup_date"
                                value="<?= e($formValues['checkup_date']) ?>"
                                <?= $isBookOnly ? '' : 'max="' . e(date('Y-m-d')) . '"' ?>
                                required
                            >
                        </div>

                        <div class="form-group">
                            <label class="form-label" for="next_visit_date">Next Visit Date</label>
                            <input
                                type="date"
                                class="form-control"
                                id="next_visit_date"
                                name="next_visit_date"
                                value="<?= e((string) $formValues['next_visit_date']) ?>"
                            >
                            <span class="field-hint">Optional follow-up date.</span>
                        </div>
                    </div>

                    <?php if (!$isBookOnly): ?>
                        <div class="form-grid">
                            <div class="form-group">
                                <label class="form-label" for="blood_pressure">Blood Pressure (mmHg) <span class="required-star">*</span></label>
                                <input
                                    type="text"
                                    class="form-control mono"
                                    id="blood_pressure"
                                    name="blood_pressure"
                                    value="<?= e((string) $formValues['blood_pressure']) ?>"
                                    placeholder="e.g., 120/80"
                                    required
                                >
                            </div>

                            <div class="form-group">
                                <label class="form-label" for="weight_kg">Weight (kg) <span class="required-star">*</span></label>
                                <input
                                    type="number"
                                    step="0.1"
                                    min="0.5"
                                    max="350"
                                    class="form-control"
                                    id="weight_kg"
                                    name="weight_kg"
                                    value="<?= e((string) $formValues['weight_kg']) ?>"
                                    placeholder="e.g., 68.5"
                                    required
                                >
                            </div>
                        </div>

                        <div class="form-group">
                            <label class="form-label" for="diagnosis">Diagnosis &amp; Clinical Notes <span class="required-star">*</span></label>
                            <textarea
                                class="form-control"
                                id="diagnosis"
                                name="diagnosis"
                                placeholder="Enter clinical findings, diagnosis, and advice..."
                                required
                            ><?= e((string) $formValues['diagnosis']) ?></textarea>
                        </div>
                    <?php endif; ?>

                    <button type="submit" class="btn btn-primary btn-block">
                        <?= $isBookOnly
                            ? 'Book Checkup Appointment'
                            : ($editCheckup ? 'Save Vitals & Diagnosis' : 'Save Checkup & Vitals') ?>
                    </button>
                </form>
            </div>
        </section>
    <?php endif; ?>

    <section class="card">
        <div class="card-header">
            <div>
                <h2 class="card-title">Checkups Ledger (<?= count($checkups) ?>)</h2>
                <p class="card-subtitle">Booked &amp; completed clinical encounters with patient intake summary</p>
            </div>
        </div>
        <div class="card-body" style="padding:0;">
            <?php if (empty($checkups)): ?>
                <div class="empty-state">No checkup records found.</div>
            <?php else: ?>
                <div class="table-responsive">
                    <table class="table">
                        <thead>
                        <tr>
                            <th>Checkup</th>
                            <th>Patient</th>
                            <th>Doctor</th>
                            <th>Vitals</th>
                            <th>Diagnosis</th>
                            <th>Follow-Up</th>
                            <th>Actions</th>
                        </tr>
                        </thead>
                        <tbody>
                        <?php foreach ($checkups as $c): ?>
                            <?php $isPending = empty($c['blood_pressure']) || empty($c['diagnosis']); ?>
                            <tr>
                                <td>
                                    <span class="mono"><strong>#<?= e((string) $c['checkup_id']) ?></strong></span><br>
                                    <small style="color:var(--text-subtle);"><?= e(format_date($c['checkup_date'])) ?></small>
                                </td>
                                <td>
                                    <strong><?= e($c['patient_name']) ?></strong>
                                    <div class="mono" style="font-size:.76rem;color:var(--text-subtle);">
                                        <?= e($c['patient_id']) ?> &middot; <?= e((string) $c['patient_age']) ?> yrs
                                    </div>
                                    <?php if (!empty($c['intake_notes'])): ?>
                                        <div style="font-size:.75rem;color:var(--accent);margin-top:.2rem;" title="<?= e($c['intake_notes']) ?>">
                                            Intake: <?= e(mb_strimwidth($c['intake_notes'], 0, 52, '...')) ?>
                                        </div>
                                    <?php endif; ?>
                                </td>
                                <td>
                                    <?= e($c['doctor_name']) ?>
                                    <div style="font-size:.77rem;color:var(--text-subtle);"><?= e($c['specialization']) ?></div>
                                </td>
                                <td>
                                    <?php if (!empty($c['blood_pressure'])): ?>
                                        <span class="mono"><?= e($c['blood_pressure']) ?></span> mmHg<br>
                                        <small><?= e((string) $c['weight_kg']) ?> kg</small>
                                    <?php else: ?>
                                        <span class="badge badge-upcoming">Awaiting Vitals</span>
                                    <?php endif; ?>
                                </td>
                                <td style="max-width:250px;">
                                    <?= !empty($c['diagnosis'])
                                        ? e($c['diagnosis'])
                                        : '<span style="color:var(--text-subtle);font-style:italic;">Booked — pending doctor consultation</span>' ?>
                                </td>
                                <td>
                                    <?php if (!empty($c['next_visit_date'])): ?>
                                        <span class="badge <?= $c['next_visit_date'] >= date('Y-m-d') ? 'badge-upcoming' : 'badge-neutral' ?>">
                                            <?= e(format_date($c['next_visit_date'])) ?>
                                        </span>
                                    <?php else: ?>
                                        <span style="color:var(--text-subtle);">—</span>
                                    <?php endif; ?>
                                </td>
                                <td>
                                    <div class="actions-row" style="gap:.35rem;">
                                        <a href="history.php?patient_id=<?= urlencode($c['patient_id']) ?>" class="btn btn-outline btn-sm">History</a>
                                        <?php if ($canClinical): ?>
                                            <a href="checkups.php?edit=<?= e((string) $c['checkup_id']) ?>" class="btn <?= $isPending ? 'btn-primary' : 'btn-outline' ?> btn-sm">
                                                <?= $isPending ? 'Record Vitals' : 'Edit' ?>
                                            </a>
                                        <?php endif; ?>
                                        <?php if ($canAddTests): ?>
                                            <a href="test_results.php?checkup_id=<?= e((string) $c['checkup_id']) ?>" class="btn btn-secondary btn-sm">
                                                + Lab (<?= e((string) $c['test_count']) ?>)
                                            </a>
                                        <?php endif; ?>
                                    </div>
                                </td>
                            </tr>
                        <?php endforeach; ?>
                        </tbody>
                    </table>
                </div>
            <?php endif; ?>
        </div>
    </section>
</div>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
