<?php
/**
 * Individual Patient Self-Registration (Sign Up with Own Username & Password)
 * Health Checkup Record Management System (SEPM AAT-2 | USN: 1MJ24CD044)
 */

declare(strict_types=1);

require_once __DIR__ . '/config/db.php';
require_once __DIR__ . '/includes/auth.php';

if (is_logged_in()) {
    header('Location: dashboard.php');
    exit;
}

$pdo = get_db();
$errors = [];

$values = [
    'patient_id'   => suggest_next_patient_id($pdo),
    'username'     => '',
    'name'         => '',
    'date_of_birth'=> '',
    'gender'       => '',
    'phone'        => '',
    'intake_notes' => '',
];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();

    $patientId = suggest_next_patient_id($pdo);
    $username = strtolower(trim($_POST['username'] ?? ''));
    $password = $_POST['password'] ?? '';
    $confirmPassword = $_POST['confirm_password'] ?? '';
    $name = trim($_POST['name'] ?? '');
    $dob = trim($_POST['date_of_birth'] ?? '');
    $gender = trim($_POST['gender'] ?? '');
    $phone = trim($_POST['phone'] ?? '');
    $intakeNotes = trim($_POST['intake_notes'] ?? '');

    $values = [
        'patient_id'   => $patientId,
        'username'     => $username,
        'name'         => $name,
        'date_of_birth'=> $dob,
        'gender'       => $gender,
        'phone'        => $phone,
        'intake_notes' => $intakeNotes,
    ];

    if (!preg_match('/^[a-z0-9._-]{3,30}$/', $username)) {
        $errors[] = 'Patient username must be 3–30 characters (letters, numbers, dots, underscores, or hyphens).';
    } elseif (is_username_taken($pdo, $username)) {
        $errors[] = 'Username "' . $username . '" is already taken. Please choose another login name.';
    }

    if (strlen($password) < 6) {
        $errors[] = 'Password must be at least 6 characters long.';
    } elseif ($password !== $confirmPassword) {
        $errors[] = 'Passwords do not match.';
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
    } elseif (($dupPid = find_duplicate_phone_patient($pdo, $digitsOnly)) !== null) {
        $errors[] = 'Phone number "' . $phone . '" is already registered to patient ' . $dupPid . '.';
    }

    if (empty($errors)) {
        $hash = password_hash($password, PASSWORD_BCRYPT);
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
                'username' => $username,
                'hash'     => $hash,
                'intake'   => $intakeNotes !== '' ? $intakeNotes : null,
            ]);

            session_regenerate_id(true);
            $_SESSION['user'] = [
                'user_id'           => 0,
                'username'          => $username,
                'full_name'         => $name,
                'role'              => 'Patient',
                'linked_doctor_id'  => null,
                'linked_patient_id' => $patientId,
            ];
            set_flash(
                'success',
                'Welcome, ' . $name . '! Your patient account (' . $patientId . ') is active. You can update your intake details below anytime.'
            );
            header('Location: patient_profile.php');
            exit;
        } catch (PDOException $ex) {
            if ($ex->getCode() === '23000') {
                $errors[] = 'That Patient ID or username already exists. Please try submitting again.';
            } else {
                throw $ex;
            }
        }
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Register New Patient — MediCare Health Checkup System</title>
    <link rel="stylesheet" href="assets/css/style.css">
</head>
<body class="auth-page">
<div class="auth-container" style="max-width:960px;">
    <section class="auth-hero">
        <div>
            <div style="display:flex;align-items:center;gap:.75rem;margin-bottom:1.1rem;">
                <div class="brand-logo" style="width:46px;height:46px;background:rgba(255,255,255,.16);">
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
                    </svg>
                </div>
                <div>
                    <div style="font-size:1.25rem;font-weight:800;letter-spacing:-.02em;">Patient Self-Registration</div>
                    <div style="font-size:.82rem;opacity:.85;">MediCare EHR &middot; SEPM AAT-2</div>
                </div>
            </div>

            <p style="font-size:.93rem;opacity:.92;margin:0 0 1rem;">
                Create your personal patient account with your own login username and password. Once signed in, you can:
            </p>
            <ul style="margin:0 0 1.2rem 1.15rem;padding:0;font-size:.9rem;line-height:1.7;opacity:.92;">
                <li>Enter and update your contact phone &amp; intake symptoms/allergies</li>
                <li>Share intake details automatically with your attending Doctor &amp; Receptionist</li>
                <li>View your chronological checkup history, vitals, and lab results</li>
                <li>Track upcoming follow-up dates and print clinical reports</li>
            </ul>

            <div style="padding:.85rem;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.22);border-radius:10px;font-size:.85rem;">
                <strong>Assigned Patient ID:</strong>
                <span class="mono" style="margin-left:.35rem;background:rgba(255,255,255,.18);padding:.15rem .45rem;border-radius:6px;">
                    <?= e($values['patient_id']) ?>
                </span>
                <div style="margin-top:.35rem;opacity:.85;">Auto-generated uniquely for your medical record. Age is computed automatically from your date of birth.</div>
            </div>
        </div>

        <div style="margin-top:1.35rem;padding-top:.9rem;border-top:1px solid rgba(255,255,255,.16);font-size:.8rem;opacity:.85;display:flex;justify-content:space-between;flex-wrap:wrap;gap:.5rem;">
            <a href="index.php" style="color:#fff;text-decoration:underline;">&larr; Back to Sign In</a>
            <span>USN: <strong>1MJ24CD044</strong></span>
        </div>
    </section>

    <section class="auth-card">
        <h1 style="margin:0 0 .25rem;font-size:1.45rem;">Create Patient Account</h1>
        <p style="margin:0 0 1.1rem;color:var(--text-subtle);font-size:.88rem;">
            Your password is encrypted using PHP <code>password_hash()</code>.
        </p>

        <?php if (!empty($errors)): ?>
            <div class="alert alert-error" role="alert">
                <div>
                    <strong>Please fix the following:</strong>
                    <ul style="margin:.35rem 0 0 1.1rem;padding:0;">
                        <?php foreach ($errors as $err): ?>
                            <li><?= e($err) ?></li>
                        <?php endforeach; ?>
                    </ul>
                </div>
            </div>
        <?php endif; ?>

        <form method="post" action="register.php" id="patientRegisterForm" novalidate>
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">

            <div class="form-grid">
                <div class="form-group">
                    <label class="form-label" for="reg_patient_id">Auto-Generated Patient ID</label>
                    <input type="text" class="form-control mono" id="reg_patient_id" value="<?= e($values['patient_id']) ?>" readonly>
                </div>

                <div class="form-group">
                    <label class="form-label" for="reg_username">Patient Username <span class="required-star">*</span></label>
                    <input
                        type="text"
                        class="form-control mono"
                        id="reg_username"
                        name="username"
                        value="<?= e($values['username']) ?>"
                        placeholder="e.g., rahul.k"
                        autocomplete="username"
                        required
                    >
                </div>
            </div>

            <div class="form-grid">
                <div class="form-group">
                    <label class="form-label" for="reg_password">Password <span class="required-star">*</span></label>
                    <input
                        type="password"
                        class="form-control"
                        id="reg_password"
                        name="password"
                        placeholder="Min 6 characters"
                        autocomplete="new-password"
                        required
                    >
                </div>

                <div class="form-group">
                    <label class="form-label" for="reg_confirm_password">Confirm Password <span class="required-star">*</span></label>
                    <input
                        type="password"
                        class="form-control"
                        id="reg_confirm_password"
                        name="confirm_password"
                        placeholder="Re-enter password"
                        autocomplete="new-password"
                        required
                    >
                </div>
            </div>

            <div class="form-group">
                <label class="form-label" for="reg_name">Full Name <span class="required-star">*</span></label>
                <input
                    type="text"
                    class="form-control"
                    id="reg_name"
                    name="name"
                    value="<?= e($values['name']) ?>"
                    placeholder="e.g., Rahul Kulkarni"
                    required
                >
            </div>

            <div class="form-grid">
                <div class="form-group">
                    <label class="form-label" for="date_of_birth">Date of Birth <span class="required-star">*</span></label>
                    <input
                        type="date"
                        class="form-control"
                        id="date_of_birth"
                        name="date_of_birth"
                        value="<?= e($values['date_of_birth']) ?>"
                        max="<?= e(date('Y-m-d')) ?>"
                        required
                    >
                </div>

                <div class="form-group">
                    <label class="form-label" for="reg_gender">Gender <span class="required-star">*</span></label>
                    <select class="form-control" id="reg_gender" name="gender" required>
                        <option value="">-- Select Gender --</option>
                        <?php foreach (['Male', 'Female', 'Other'] as $g): ?>
                            <option value="<?= e($g) ?>" <?= $values['gender'] === $g ? 'selected' : '' ?>><?= e($g) ?></option>
                        <?php endforeach; ?>
                    </select>
                </div>
            </div>

            <div class="form-group">
                <div class="age-preview-box" id="age_preview">
                    Select a Date of Birth to preview age
                </div>
            </div>

            <div class="form-group">
                <label class="form-label" for="reg_phone">Phone Number <span class="required-star">*</span></label>
                <input
                    type="tel"
                    class="form-control"
                    id="reg_phone"
                    name="phone"
                    value="<?= e($values['phone']) ?>"
                    placeholder="e.g., 9845099887"
                    required
                >
            </div>

            <div class="form-group">
                <label class="form-label" for="reg_intake_notes">Personal Intake Notes / Symptoms / Allergies (Optional)</label>
                <textarea
                    class="form-control"
                    id="reg_intake_notes"
                    name="intake_notes"
                    placeholder="e.g., Allergies, current medications, symptoms, emergency contact..."
                    style="min-height:74px;"
                ><?= e($values['intake_notes']) ?></textarea>
            </div>

            <button type="submit" class="btn btn-primary btn-block" style="padding:.72rem 1rem;">
                Register &amp; Sign In
            </button>
        </form>
    </section>
</div>
<script src="assets/js/validation.js"></script>
</body>
</html>
