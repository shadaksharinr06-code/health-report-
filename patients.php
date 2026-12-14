<?php
/**
 * Patient Registration & Directory
 * Supports staff-assisted registration (with optional patient login credentials),
 * intake details visibility for Doctors/Receptionists, and dynamic age calculation.
 */

declare(strict_types=1);

require_once __DIR__ . '/config/db.php';
require_once __DIR__ . '/includes/auth.php';

require_permission('patients_view');

$pdo = get_db();
$canManage = has_permission('patients_manage');
$canBookOrLog = has_permission('checkups_manage') || has_permission('checkups_book');

$pageTitle = $canManage ? 'Patients & Registration' : 'Patient Directory';
$pageSubtitle = 'Registered patients, dynamic age, patient-entered intake notes, and quick checkup selection';

$errors = [];
$editPatient = null;

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!$canManage) {
        http_response_code(403);
        set_flash('error', 'Only Admin and Receptionist roles can modify patient records.');
        header('Location: patients.php');
        exit;
    }

    verify_csrf();
    $action = $_POST['action'] ?? 'create';

    if ($action === 'delete') {
        $delId = trim($_POST['patient_id'] ?? '');
        if ($delId !== '') {
            $chkCountStmt = $pdo->prepare('SELECT COUNT(*) FROM checkup WHERE patient_id = :pid');
            $chkCountStmt->execute(['pid' => $delId]);
            if ((int) $chkCountStmt->fetchColumn() > 0) {
                set_flash('warning', 'Cannot delete patient ' . $delId . ' because checkup records exist for this patient.');
            } else {
                $delStmt = $pdo->prepare('DELETE FROM patient WHERE patient_id = :pid');
                $delStmt->execute(['pid' => $delId]);
                set_flash('success', 'Patient ' . $delId . ' removed.');
            }
        }
        header('Location: patients.php');
        exit;
    }

    $patientId = strtoupper(trim($_POST['patient_id'] ?? ''));
    $name = trim($_POST['name'] ?? '');
    $dob = trim($_POST['date_of_birth'] ?? '');
    $gender = trim($_POST['gender'] ?? '');
    $phone = trim($_POST['phone'] ?? '');
    $username = strtolower(trim($_POST['username'] ?? ''));
    $password = $_POST['password'] ?? '';
    $intakeNotes = trim($_POST['intake_notes'] ?? '');

    if ($action === 'create') {
        if (!preg_match('/^[A-Za-z0-9\-]{3,20}$/', $patientId)) {
            $errors[] = 'Patient ID must be 3–20 characters (letters, numbers, or hyphens).';
        }
    }
    if (mb_strlen($name) < 2 || mb_strlen($name) > 100 || !preg_match('/^[A-Za-z][A-Za-z\s.\'-]{1,99}$/', $name)) {
        $errors[] = 'Full name must be 2–100 characters and contain only letters, spaces, periods, hyphens, or apostrophes.';
    }
    $calcAge = calculate_age($dob);
    if ($calcAge === null || $calcAge < 0 || $calcAge > 125) {
        $errors[] = 'Please provide a valid date of birth (not in the future, age 0–125).';
    }
    if (!in_array($gender, ['Male', 'Female', 'Other'], true)) {
        $errors[] = 'Please select a valid gender.';
    }
    $digitsOnly = (string) preg_replace('/[\s\-+()]/', '', $phone);
    if (!preg_match('/^\d{10,15}$/', $digitsOnly)) {
        $errors[] = 'Phone number must contain 10 to 15 digits.';
    }

    if ($username !== '') {
        if (!preg_match('/^[a-z0-9._-]{3,30}$/', $username)) {
            $errors[] = 'Patient username must be 3–30 characters (letters, numbers, dots, underscores, or hyphens).';
        } elseif (is_username_taken($pdo, $username, $action === 'update' ? $patientId : null)) {
            $errors[] = 'Username "' . $username . '" is already taken.';
        }
    }

    if ($action === 'create' && $username !== '' && strlen($password) < 6) {
        $errors[] = 'Please set a password (at least 6 characters) when assigning a patient login username.';
    }
    if ($password !== '' && strlen($password) < 6) {
        $errors[] = 'Password must be at least 6 characters long.';
    }
    if ($password !== '' && $username === '') {
        $errors[] = 'Please enter a patient username if you are setting a login password.';
    }

    if (empty($errors)) {
        $dupPhonePid = find_duplicate_phone_patient($pdo, $digitsOnly, $action === 'update' ? $patientId : null);
        if ($dupPhonePid !== null) {
            $errors[] = 'Phone number "' . $phone . '" is already registered to patient ' . $dupPhonePid . '.';
        }
    }

    if (empty($errors)) {
        $usernameParam = $username !== '' ? $username : null;
        $intakeParam = $intakeNotes !== '' ? $intakeNotes : null;

        if ($action === 'create') {
            $dupStmt = $pdo->prepare('SELECT COUNT(*) FROM patient WHERE patient_id = :pid');
            $dupStmt->execute(['pid' => $patientId]);
            if ((int) $dupStmt->fetchColumn() > 0) {
                $errors[] = 'Patient ID "' . $patientId . '" already exists. Please use a unique Patient ID.';
            } else {
                $hashParam = $password !== '' ? password_hash($password, PASSWORD_BCRYPT) : null;
                try {
                    $ins = $pdo->prepare(
                        'INSERT INTO patient (patient_id, name, date_of_birth, gender, phone, username, password_hash, intake_notes)
                         VALUES (:pid, :name, :dob, :gender, :phone, :username, :hash, :intake)'
                    );
                    $ins->execute([
                        'pid'      => $patientId,
                        'name'     => $name,
                        'dob'      => $dob,
                        'gender'   => $gender,
                        'phone'    => $phone,
                        'username' => $usernameParam,
                        'hash'     => $hashParam,
                        'intake'   => $intakeParam,
                    ]);
                    $_SESSION['registered_patient'] = [
                        'patient_id' => $patientId,
                        'name'       => $name,
                        'age'        => $calcAge,
                        'username'   => $usernameParam,
                    ];
                    header('Location: patients.php');
                    exit;
                } catch (PDOException $ex) {
                    if ($ex->getCode() === '23000') {
                        $errors[] = 'Duplicate Patient ID, username, or phone conflict detected.';
                    } else {
                        throw $ex;
                    }
                }
            }
        } elseif ($action === 'update') {
            if ($password !== '') {
                $upd = $pdo->prepare(
                    'UPDATE patient
                     SET name = :name, date_of_birth = :dob, gender = :gender, phone = :phone,
                         username = :username, password_hash = :hash, intake_notes = :intake
                     WHERE patient_id = :pid'
                );
                $upd->execute([
                    'name'     => $name,
                    'dob'      => $dob,
                    'gender'   => $gender,
                    'phone'    => $phone,
                    'username' => $usernameParam,
                    'hash'     => password_hash($password, PASSWORD_BCRYPT),
                    'intake'   => $intakeParam,
                    'pid'      => $patientId,
                ]);
            } else {
                $upd = $pdo->prepare(
                    'UPDATE patient
                     SET name = :name, date_of_birth = :dob, gender = :gender, phone = :phone,
                         username = :username, intake_notes = :intake
                     WHERE patient_id = :pid'
                );
                $upd->execute([
                    'name'     => $name,
                    'dob'      => $dob,
                    'gender'   => $gender,
                    'phone'    => $phone,
                    'username' => $usernameParam,
                    'intake'   => $intakeParam,
                    'pid'      => $patientId,
                ]);
            }
            set_flash('success', 'Verified & updated patient "' . $name . '" (' . $patientId . ').');
            header('Location: patients.php');
            exit;
        }
    }

    if (!empty($errors) && $action === 'update') {
        $editPatient = [
            'patient_id'    => $patientId,
            'name'          => $name,
            'date_of_birth' => $dob,
            'gender'        => $gender,
            'phone'         => $phone,
            'username'      => $username,
            'intake_notes'  => $intakeNotes,
        ];
    }
}

if ($canManage && $editPatient === null && isset($_GET['edit'])) {
    $editId = trim($_GET['edit']);
    $stmt = $pdo->prepare(
        'SELECT patient_id, name, date_of_birth, gender, phone, username, intake_notes
         FROM patient WHERE patient_id = :pid LIMIT 1'
    );
    $stmt->execute(['pid' => $editId]);
    $editPatient = $stmt->fetch() ?: null;
}

$filterQuery = trim($_GET['q'] ?? '');
$sql = 'SELECT p.patient_id, p.name, p.date_of_birth, p.gender, p.phone, p.username, p.intake_notes,
               TIMESTAMPDIFF(YEAR, p.date_of_birth, CURDATE()) AS age,
               COUNT(c.checkup_id) AS visit_count
        FROM patient p
        LEFT JOIN checkup c ON c.patient_id = p.patient_id';
$params = [];
if ($filterQuery !== '') {
    $sql .= ' WHERE p.patient_id LIKE :q1 OR p.name LIKE :q2 OR p.phone LIKE :q3 OR p.username LIKE :q4';
    $like = '%' . $filterQuery . '%';
    $params = ['q1' => $like, 'q2' => $like, 'q3' => $like, 'q4' => $like];
}
$sql .= ' GROUP BY p.patient_id, p.name, p.date_of_birth, p.gender, p.phone, p.username, p.intake_notes
          ORDER BY p.patient_id DESC';

$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$patients = $stmt->fetchAll();

$formValues = $editPatient ?? [
    'patient_id'    => $_POST['patient_id'] ?? suggest_next_patient_id($pdo),
    'name'          => $_POST['name'] ?? '',
    'date_of_birth' => $_POST['date_of_birth'] ?? '',
    'gender'        => $_POST['gender'] ?? '',
    'phone'         => $_POST['phone'] ?? '',
    'username'      => $_POST['username'] ?? '',
    'intake_notes'  => $_POST['intake_notes'] ?? '',
];

$registeredPatientBanner = $_SESSION['registered_patient'] ?? null;
unset($_SESSION['registered_patient']);

require_once __DIR__ . '/includes/header.php';
?>

<?php if ($registeredPatientBanner): ?>
    <div class="alert alert-success" role="status" style="flex-wrap:wrap;">
        <div>
            <strong>Patient Registered:</strong>
            <?= e($registeredPatientBanner['name']) ?>
            (<span class="mono"><?= e($registeredPatientBanner['patient_id']) ?></span>,
            Age <?= e((string) $registeredPatientBanner['age']) ?> yrs<?= !empty($registeredPatientBanner['username']) ? ', Login: ' . e($registeredPatientBanner['username']) : '' ?>) has been saved.
        </div>
        <div class="actions-row" style="gap:.45rem;">
            <a href="history.php?patient_id=<?= urlencode($registeredPatientBanner['patient_id']) ?>" class="btn btn-outline btn-sm" style="background:#fff;">
                View Patient Profile
            </a>
            <?php if ($canBookOrLog): ?>
                <a href="checkups.php?patient_id=<?= urlencode($registeredPatientBanner['patient_id']) ?>" class="btn btn-primary btn-sm">
                    Book Checkup Now
                </a>
            <?php endif; ?>
        </div>
    </div>
<?php endif; ?>

<?php if (!empty($errors)): ?>
    <div class="alert alert-error" role="alert">
        <div>
            <strong>Please correct the following:</strong>
            <ul style="margin:.35rem 0 0 1.1rem;padding:0;">
                <?php foreach ($errors as $err): ?>
                    <li><?= e($err) ?></li>
                <?php endforeach; ?>
            </ul>
        </div>
    </div>
<?php endif; ?>

<div class="<?= $canManage ? 'grid-sidebar-form' : '' ?>">
    <?php if ($canManage): ?>
        <section class="card">
            <div class="card-header">
                <div>
                    <h2 class="card-title"><?= $editPatient ? 'Verify / Edit Patient Record' : 'Register New Patient' ?></h2>
                    <p class="card-subtitle">Unique ID, dynamic age &amp; optional patient login credentials</p>
                </div>
                <?php if ($editPatient): ?>
                    <a href="patients.php" class="btn btn-outline btn-sm">Cancel Edit</a>
                <?php endif; ?>
            </div>
            <div class="card-body">
                <form method="post" action="patients.php" id="patientForm" novalidate>
                    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                    <input type="hidden" name="action" value="<?= $editPatient ? 'update' : 'create' ?>">

                    <div class="form-group">
                        <label class="form-label" for="patient_id">Patient ID <span class="required-star">*</span></label>
                        <input
                            type="text"
                            class="form-control mono"
                            id="patient_id"
                            name="patient_id"
                            value="<?= e($formValues['patient_id']) ?>"
                            placeholder="e.g., PAT-1007"
                            <?= $editPatient ? 'readonly' : 'required' ?>
                        >
                        <span class="field-hint">Unique identifier (auto-suggested, editable).</span>
                    </div>

                    <div class="form-group">
                        <label class="form-label" for="name">Full Name <span class="required-star">*</span></label>
                        <input
                            type="text"
                            class="form-control"
                            id="name"
                            name="name"
                            value="<?= e($formValues['name']) ?>"
                            placeholder="e.g., Kavita Krishnan"
                            required
                        >
                    </div>

                    <div class="form-group">
                        <label class="form-label" for="date_of_birth">Date of Birth <span class="required-star">*</span></label>
                        <input
                            type="date"
                            class="form-control"
                            id="date_of_birth"
                            name="date_of_birth"
                            value="<?= e($formValues['date_of_birth']) ?>"
                            max="<?= e(date('Y-m-d')) ?>"
                            required
                        >
                    </div>

                    <div class="form-group">
                        <div class="age-preview-box" id="age_preview">
                            Select a Date of Birth to preview age
                        </div>
                        <span class="field-hint">Age is derived dynamically from DOB (not stored in DB).</span>
                    </div>

                    <div class="form-grid">
                        <div class="form-group">
                            <label class="form-label" for="gender">Gender <span class="required-star">*</span></label>
                            <select class="form-control" id="gender" name="gender" required>
                                <option value="">-- Select Gender --</option>
                                <?php foreach (['Male', 'Female', 'Other'] as $g): ?>
                                    <option value="<?= e($g) ?>" <?= $formValues['gender'] === $g ? 'selected' : '' ?>><?= e($g) ?></option>
                                <?php endforeach; ?>
                            </select>
                        </div>

                        <div class="form-group">
                            <label class="form-label" for="phone">Phone Number <span class="required-star">*</span></label>
                            <input
                                type="tel"
                                class="form-control"
                                id="phone"
                                name="phone"
                                value="<?= e($formValues['phone']) ?>"
                                placeholder="e.g., 9845011223"
                                required
                            >
                        </div>
                    </div>

                    <div style="border-top:1px solid var(--border);margin:.75rem 0 1rem;padding-top:.85rem;">
                        <div style="font-size:.78rem;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--text-subtle);margin-bottom:.6rem;">
                            Patient Portal Login (Optional)
                        </div>
                        <div class="form-grid">
                            <div class="form-group">
                                <label class="form-label" for="pt_username">Login Username</label>
                                <input
                                    type="text"
                                    class="form-control mono"
                                    id="pt_username"
                                    name="username"
                                    value="<?= e((string) ($formValues['username'] ?? '')) ?>"
                                    placeholder="e.g., kavita.k"
                                >
                            </div>
                            <div class="form-group">
                                <label class="form-label" for="pt_password"><?= $editPatient ? 'Reset Password' : 'Password' ?></label>
                                <input
                                    type="password"
                                    class="form-control"
                                    id="pt_password"
                                    name="password"
                                    placeholder="<?= $editPatient ? 'Blank = keep current' : 'Min 6 chars' ?>"
                                    autocomplete="new-password"
                                >
                            </div>
                        </div>
                        <div class="form-group" style="margin-bottom:0;">
                            <label class="form-label" for="pt_intake_notes">Intake Notes / Symptoms</label>
                            <textarea
                                class="form-control"
                                id="pt_intake_notes"
                                name="intake_notes"
                                placeholder="Self-entered or front-desk intake notes..."
                                style="min-height:68px;"
                            ><?= e((string) ($formValues['intake_notes'] ?? '')) ?></textarea>
                        </div>
                    </div>

                    <button type="submit" class="btn btn-primary btn-block">
                        <?= $editPatient ? 'Save &amp; Verify Patient Changes' : 'Register Patient' ?>
                    </button>
                </form>
            </div>
        </section>
    <?php endif; ?>

    <section class="card">
        <div class="card-header">
            <div>
                <h2 class="card-title">Registered Patients (<?= count($patients) ?>)</h2>
                <p class="card-subtitle">Live MySQL age, login username &amp; patient-entered intake notes</p>
            </div>
            <form method="get" action="patients.php" class="actions-row" style="gap:.4rem;">
                <input
                    type="text"
                    class="form-control"
                    id="patientQuickSearch"
                    name="q"
                    value="<?= e($filterQuery) ?>"
                    placeholder="Quick search ID, name, phone..."
                    style="width:220px;padding:.4rem .65rem;"
                >
                <button type="submit" class="btn btn-outline btn-sm">Search</button>
                <?php if ($filterQuery !== ''): ?>
                    <a href="patients.php" class="btn btn-outline btn-sm">Reset</a>
                <?php endif; ?>
            </form>
        </div>
        <div class="card-body" style="padding:0;">
            <?php if (empty($patients)): ?>
                <div class="empty-state">No matching patients found.</div>
            <?php else: ?>
                <div class="table-responsive">
                    <table class="table">
                        <thead>
                        <tr>
                            <th>Patient ID</th>
                            <th>Name &amp; Login</th>
                            <th>DOB &amp; Age</th>
                            <th>Gender &amp; Phone</th>
                            <th>Patient-Entered Intake</th>
                            <th>Visits</th>
                            <th>Actions</th>
                        </tr>
                        </thead>
                        <tbody>
                        <?php foreach ($patients as $p): ?>
                            <tr
                                data-patient-row="1"
                                data-search="<?= e(strtolower($p['patient_id'] . ' ' . $p['name'] . ' ' . $p['phone'] . ' ' . ($p['username'] ?? ''))) ?>"
                            >
                                <td class="mono"><strong><?= e($p['patient_id']) ?></strong></td>
                                <td>
                                    <strong><?= e($p['name']) ?></strong>
                                    <?php if (!empty($p['username'])): ?>
                                        <div class="mono" style="font-size:.75rem;color:var(--text-subtle);">@<?= e($p['username']) ?></div>
                                    <?php endif; ?>
                                </td>
                                <td>
                                    <span><?= e(format_date($p['date_of_birth'])) ?></span><br>
                                    <span class="badge badge-neutral"><?= e((string) $p['age']) ?> yrs</span>
                                </td>
                                <td>
                                    <span><?= e($p['gender']) ?></span><br>
                                    <span class="mono" style="font-size:.82rem;"><?= e($p['phone']) ?></span>
                                </td>
                                <td style="max-width:240px;font-size:.82rem;color:var(--text-muted);">
                                    <?= !empty($p['intake_notes']) ? e($p['intake_notes']) : '<span style="color:var(--text-subtle);font-style:italic;">None entered</span>' ?>
                                </td>
                                <td><?= e((string) $p['visit_count']) ?></td>
                                <td>
                                    <div class="actions-row" style="gap:.35rem;">
                                        <a href="history.php?patient_id=<?= urlencode($p['patient_id']) ?>" class="btn btn-outline btn-sm">Profile</a>
                                        <?php if ($canBookOrLog): ?>
                                            <a href="checkups.php?patient_id=<?= urlencode($p['patient_id']) ?>" class="btn btn-primary btn-sm">
                                                <?= has_permission('checkups_manage') ? 'Checkup' : 'Book Checkup' ?>
                                            </a>
                                        <?php endif; ?>
                                        <?php if ($canManage): ?>
                                            <a href="patients.php?edit=<?= urlencode($p['patient_id']) ?>" class="btn btn-outline btn-sm">Edit</a>
                                            <?php if ((int) $p['visit_count'] === 0): ?>
                                                <form method="post" action="patients.php" style="display:inline;" onsubmit="return confirm('Delete patient <?= e($p['patient_id']) ?>?');">
                                                    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                                                    <input type="hidden" name="action" value="delete">
                                                    <input type="hidden" name="patient_id" value="<?= e($p['patient_id']) ?>">
                                                    <button type="submit" class="btn btn-danger btn-sm">Delete</button>
                                                </form>
                                            <?php endif; ?>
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
