<?php
/**
 * Patient Self-Service Profile & Intake Details Portal
 * Allows an authenticated patient to update their phone and self-entered intake details.
 */

declare(strict_types=1);

require_once __DIR__ . '/config/db.php';
require_once __DIR__ . '/includes/auth.php';

require_permission('patient_portal');

$pdo = get_db();
$user = current_user();
$patientId = (string) ($user['linked_patient_id'] ?? '');

if ($patientId === '') {
    set_flash('error', 'No patient profile is linked to this session.');
    header('Location: dashboard.php');
    exit;
}

$pageTitle = 'My Profile & Intake Details';
$pageSubtitle = 'Update your contact number and intake notes shared with doctors and receptionists';

$errors = [];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();

    $phone = trim($_POST['phone'] ?? '');
    $intakeNotes = trim($_POST['intake_notes'] ?? '');
    $newPassword = $_POST['new_password'] ?? '';
    $confirmPassword = $_POST['confirm_password'] ?? '';

    $digitsOnly = (string) preg_replace('/[\s\-+()]/', '', $phone);
    if (!preg_match('/^\d{10,15}$/', $digitsOnly)) {
        $errors[] = 'Phone number must contain 10 to 15 digits.';
    } elseif (($dupPid = find_duplicate_phone_patient($pdo, $digitsOnly, $patientId)) !== null) {
        $errors[] = 'Phone number "' . $phone . '" is already registered to another patient (' . $dupPid . ').';
    }

    if ($newPassword !== '') {
        if (strlen($newPassword) < 6) {
            $errors[] = 'New password must be at least 6 characters long.';
        } elseif ($newPassword !== $confirmPassword) {
            $errors[] = 'New password and confirmation do not match.';
        }
    }

    if (empty($errors)) {
        if ($newPassword !== '') {
            $upd = $pdo->prepare(
                'UPDATE patient
                 SET phone = :phone, intake_notes = :intake, password_hash = :hash
                 WHERE patient_id = :pid'
            );
            $upd->execute([
                'phone'  => $phone,
                'intake' => $intakeNotes !== '' ? $intakeNotes : null,
                'hash'   => password_hash($newPassword, PASSWORD_BCRYPT),
                'pid'    => $patientId,
            ]);
            set_flash('success', 'Your contact phone, intake details, and password have been updated.');
        } else {
            $upd = $pdo->prepare(
                'UPDATE patient
                 SET phone = :phone, intake_notes = :intake
                 WHERE patient_id = :pid'
            );
            $upd->execute([
                'phone'  => $phone,
                'intake' => $intakeNotes !== '' ? $intakeNotes : null,
                'pid'    => $patientId,
            ]);
            set_flash('success', 'Your personal and intake details have been updated and shared with the care team.');
        }
        header('Location: patient_profile.php');
        exit;
    }
}

$stmt = $pdo->prepare(
    'SELECT patient_id, name, date_of_birth, gender, phone, username, intake_notes,
            TIMESTAMPDIFF(YEAR, date_of_birth, CURDATE()) AS age
     FROM patient
     WHERE patient_id = :pid
     LIMIT 1'
);
$stmt->execute(['pid' => $patientId]);
$patient = $stmt->fetch();

if (!$patient) {
    set_flash('error', 'Patient record not found.');
    header('Location: dashboard.php');
    exit;
}

$phoneVal = $_POST['phone'] ?? $patient['phone'];
$intakeVal = $_POST['intake_notes'] ?? ($patient['intake_notes'] ?? '');

require_once __DIR__ . '/includes/header.php';
?>

<?php if (!empty($errors)): ?>
    <div class="alert alert-error" role="alert">
        <div>
            <strong>Could not save your updates:</strong>
            <ul style="margin:.35rem 0 0 1.1rem;padding:0;">
                <?php foreach ($errors as $err): ?>
                    <li><?= e($err) ?></li>
                <?php endforeach; ?>
            </ul>
        </div>
    </div>
<?php endif; ?>

<div class="patient-summary-banner">
    <div>
        <h2><?= e($patient['name']) ?></h2>
        <div class="patient-meta-pills">
            <span class="meta-pill mono">Patient ID: <?= e($patient['patient_id']) ?></span>
            <span class="meta-pill mono">Login: <?= e($patient['username'] ?? '—') ?></span>
            <span class="meta-pill">DOB: <?= e(format_date($patient['date_of_birth'])) ?> (<?= e((string) $patient['age']) ?> yrs)</span>
            <span class="meta-pill"><?= e($patient['gender']) ?></span>
        </div>
    </div>
    <a href="history.php" class="btn btn-outline" style="background:#fff;color:var(--primary-dark);border:none;">
        View My Checkup History
    </a>
</div>

<div class="grid-2">
    <section class="card">
        <div class="card-header">
            <div>
                <h2 class="card-title">Update Personal &amp; Intake Details</h2>
                <p class="card-subtitle">Doctors and Receptionists can view these notes during your visit</p>
            </div>
        </div>
        <div class="card-body">
            <form method="post" action="patient_profile.php" id="patientIntakeForm" novalidate>
                <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">

                <div class="form-group">
                    <label class="form-label" for="profile_phone">Contact Phone Number <span class="required-star">*</span></label>
                    <input
                        type="tel"
                        class="form-control"
                        id="profile_phone"
                        name="phone"
                        value="<?= e($phoneVal) ?>"
                        placeholder="e.g., 9845011223"
                        required
                    >
                    <span class="field-hint">10–15 digits. Kept up to date for appointment reminders.</span>
                </div>

                <div class="form-group">
                    <label class="form-label" for="intake_notes">Self-Entered Intake Details / Symptoms / Allergies</label>
                    <textarea
                        class="form-control"
                        id="intake_notes"
                        name="intake_notes"
                        placeholder="Describe current symptoms, known drug/food allergies, ongoing medications, or emergency contact details..."
                        style="min-height:130px;"
                    ><?= e($intakeVal) ?></textarea>
                    <span class="field-hint">Visible to your Doctor and Receptionist (your password is never visible to staff).</span>
                </div>

                <div style="border-top:1px solid var(--border);margin:1.1rem 0 1rem;padding-top:1rem;">
                    <div style="font-size:.82rem;font-weight:700;color:var(--text-subtle);margin-bottom:.65rem;">
                        Change Password (Optional)
                    </div>
                    <div class="form-grid">
                        <div class="form-group">
                            <label class="form-label" for="new_password">New Password</label>
                            <input type="password" class="form-control" id="new_password" name="new_password" placeholder="Leave blank to keep current" autocomplete="new-password">
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="confirm_password">Confirm Password</label>
                            <input type="password" class="form-control" id="confirm_password" name="confirm_password" placeholder="Repeat new password" autocomplete="new-password">
                        </div>
                    </div>
                </div>

                <button type="submit" class="btn btn-primary btn-block">Save Personal &amp; Intake Details</button>
            </form>
        </div>
    </section>

    <section class="card">
        <div class="card-header">
            <div>
                <h2 class="card-title">Registered Identity Summary</h2>
                <p class="card-subtitle">Managed by clinic registration (contact front desk to correct DOB or legal name)</p>
            </div>
        </div>
        <div class="card-body">
            <div class="table-responsive">
                <table class="table">
                    <tbody>
                    <tr><th>Patient ID</th><td class="mono"><strong><?= e($patient['patient_id']) ?></strong></td></tr>
                    <tr><th>Login Username</th><td class="mono"><?= e($patient['username'] ?? 'Not set') ?></td></tr>
                    <tr><th>Full Name</th><td><strong><?= e($patient['name']) ?></strong></td></tr>
                    <tr><th>Date of Birth</th><td><?= e(format_date($patient['date_of_birth'])) ?></td></tr>
                    <tr><th>Calculated Age</th><td><span class="badge badge-neutral"><?= e((string) $patient['age']) ?> years</span></td></tr>
                    <tr><th>Gender</th><td><?= e($patient['gender']) ?></td></tr>
                    <tr><th>Current Phone</th><td class="mono"><?= e($patient['phone']) ?></td></tr>
                    <tr>
                        <th>Intake Notes on File</th>
                        <td><?= !empty($patient['intake_notes']) ? nl2br(e($patient['intake_notes'])) : '<span style="color:var(--text-subtle);font-style:italic;">No intake notes added yet.</span>' ?></td>
                    </tr>
                    </tbody>
                </table>
            </div>
        </div>
    </section>
</div>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
