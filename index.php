<?php
/**
 * Role-Based Login, Patient Auth & Demo Switcher
 * Health Checkup Record Management System (SEPM AAT-2 | USN: 1MJ24CD044)
 */

declare(strict_types=1);

require_once __DIR__ . '/config/db.php';
require_once __DIR__ . '/includes/auth.php';

if (is_logged_in()) {
    header('Location: dashboard.php');
    exit;
}

$error = '';
$usernameInput = '';
$roleHintInput = '';
$flash = get_flash();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $usernameInput = trim($_POST['username'] ?? '');
    $passwordInput = $_POST['password'] ?? '';
    $roleHintInput = trim($_POST['role_hint'] ?? '');

    if ($usernameInput === '' || $passwordInput === '') {
        $error = 'Please enter both username and password.';
    } else {
        $pdo = get_db();
        $authenticatedUser = null;

        // 1. Check staff accounts (`users` table) unless explicitly logging in as Patient
        if ($roleHintInput !== 'Patient') {
            $stmt = $pdo->prepare(
                'SELECT user_id, username, password_hash, full_name, role, linked_doctor_id
                 FROM users
                 WHERE username = :username
                 LIMIT 1'
            );
            $stmt->execute(['username' => $usernameInput]);
            $staff = $stmt->fetch();
            if ($staff && password_verify($passwordInput, $staff['password_hash'])) {
                if ($roleHintInput !== '' && $staff['role'] !== $roleHintInput) {
                    $error = 'Selected role (' . $roleHintInput . ') does not match this account (' . $staff['role'] . ').';
                } else {
                    $authenticatedUser = [
                        'user_id'           => (int) $staff['user_id'],
                        'username'          => $staff['username'],
                        'full_name'         => $staff['full_name'],
                        'role'              => $staff['role'],
                        'linked_doctor_id'  => $staff['linked_doctor_id'],
                        'linked_patient_id' => null,
                    ];
                }
            }
        }

        // 2. Check individual patient accounts (`patient` table)
        if ($authenticatedUser === null && $error === '' && ($roleHintInput === '' || $roleHintInput === 'Patient')) {
            $pStmt = $pdo->prepare(
                'SELECT patient_id, name, username, password_hash
                 FROM patient
                 WHERE username = :username AND password_hash IS NOT NULL
                 LIMIT 1'
            );
            $pStmt->execute(['username' => $usernameInput]);
            $pt = $pStmt->fetch();
            if ($pt && password_verify($passwordInput, $pt['password_hash'])) {
                $authenticatedUser = [
                    'user_id'           => 0,
                    'username'          => $pt['username'],
                    'full_name'         => $pt['name'],
                    'role'              => 'Patient',
                    'linked_doctor_id'  => null,
                    'linked_patient_id' => $pt['patient_id'],
                ];
            }
        }

        if ($authenticatedUser !== null) {
            session_regenerate_id(true);
            $_SESSION['user'] = $authenticatedUser;
            set_flash('success', 'Signed in as ' . $authenticatedUser['full_name'] . ' (' . $authenticatedUser['role'] . ').');
            header('Location: dashboard.php');
            exit;
        }

        if ($error === '') {
            $error = 'Invalid username or password.';
        }
    }
}

$demoAccounts = [
    [
        'role'     => 'Admin',
        'username' => 'admin',
        'password' => 'password',
        'desc'     => 'Full access: manage doctors, patients, checkups & lab tests',
    ],
    [
        'role'     => 'Receptionist',
        'username' => 'reception',
        'password' => 'password',
        'desc'     => 'Register/verify patients, view intake notes & book checkups',
    ],
    [
        'role'     => 'Doctor',
        'username' => 'doctor',
        'password' => 'password',
        'desc'     => 'Review patient intake notes, record vitals, diagnosis & follow-ups',
    ],
    [
        'role'     => 'Lab Technician',
        'username' => 'labtech',
        'password' => 'password',
        'desc'     => 'Enter & manage lab test results linked to checkups',
    ],
    [
        'role'     => 'Patient',
        'username' => 'patient',
        'password' => 'password',
        'desc'     => 'Update own phone/intake notes & view history (Aarav Sharma · PAT-1001)',
    ],
];
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Sign In — MediCare Health Checkup System</title>
    <link rel="stylesheet" href="assets/css/style.css">
</head>
<body class="auth-page">
<div class="auth-container">
    <section class="auth-hero">
        <div>
            <div style="display:flex;align-items:center;gap:.75rem;margin-bottom:1.1rem;">
                <div class="brand-logo" style="width:46px;height:46px;background:rgba(255,255,255,.16);">
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
                    </svg>
                </div>
                <div>
                    <div style="font-size:1.25rem;font-weight:800;letter-spacing:-.02em;">MediCare EHR</div>
                    <div style="font-size:.82rem;opacity:.85;">Health Checkup Record Management System</div>
                </div>
            </div>

            <p style="font-size:.93rem;opacity:.92;margin:0 0 1rem;">
                Normalized MySQL clinical records with individual patient accounts, self-entered intake details, dynamic age calculation, vitals &amp; lab tracking, and printable visit histories.
            </p>

            <div style="font-size:.78rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;opacity:.8;">
                Quick Demo Role Switcher (1-Click Sign In)
            </div>
            <div class="demo-grid">
                <?php foreach ($demoAccounts as $acc): ?>
                    <button
                        type="button"
                        class="demo-role-btn"
                        data-username="<?= e($acc['username']) ?>"
                        data-password="<?= e($acc['password']) ?>"
                        data-role="<?= e($acc['role']) ?>"
                    >
                        <div>
                            <strong><?= e($acc['role']) ?></strong>
                            <small><?= e($acc['desc']) ?></small>
                        </div>
                        <span class="mono" style="font-size:.76rem;background:rgba(255,255,255,.16);padding:.2rem .5rem;border-radius:6px;">
                            <?= e($acc['username']) ?>
                        </span>
                    </button>
                <?php endforeach; ?>
            </div>
        </div>

        <div style="margin-top:1.35rem;padding-top:.9rem;border-top:1px solid rgba(255,255,255,.16);font-size:.8rem;opacity:.85;display:flex;justify-content:space-between;flex-wrap:wrap;gap:.5rem;">
            <span>SEPM AAT-2 Project</span>
            <span>USN: <strong>1MJ24CD044</strong></span>
        </div>
    </section>

    <section class="auth-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:.75rem;flex-wrap:wrap;margin-bottom:1rem;">
            <div>
                <h1 style="margin:0 0 .25rem;font-size:1.5rem;">Sign In</h1>
                <p style="margin:0;color:var(--text-subtle);font-size:.9rem;">
                    Staff or registered patient login, or quick demo role.
                </p>
            </div>
            <a href="register.php" class="btn btn-secondary btn-sm">New Patient? Register</a>
        </div>

        <?php if ($flash): ?>
            <div class="alert alert-<?= e($flash['type']) ?>" role="alert">
                <span><?= e($flash['message']) ?></span>
            </div>
        <?php endif; ?>

        <?php if ($error !== ''): ?>
            <div class="alert alert-error" role="alert">
                <span><?= e($error) ?></span>
            </div>
        <?php endif; ?>

        <form method="post" action="index.php" id="loginForm" novalidate>
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">

            <div class="form-group">
                <label class="form-label" for="role_hint">Role (Optional Verification)</label>
                <select class="form-control" id="role_hint" name="role_hint">
                    <option value="">Auto-detect from account</option>
                    <?php foreach (['Admin', 'Receptionist', 'Doctor', 'Lab Technician', 'Patient'] as $r): ?>
                        <option value="<?= e($r) ?>" <?= $roleHintInput === $r ? 'selected' : '' ?>><?= e($r) ?></option>
                    <?php endforeach; ?>
                </select>
            </div>

            <div class="form-group">
                <label class="form-label" for="username">Username <span class="required-star">*</span></label>
                <input
                    type="text"
                    class="form-control"
                    id="username"
                    name="username"
                    value="<?= e($usernameInput ?: 'admin') ?>"
                    placeholder="e.g., admin, reception, doctor, labtech, patient, priya"
                    autocomplete="username"
                    required
                >
            </div>

            <div class="form-group">
                <label class="form-label" for="password">Password <span class="required-star">*</span></label>
                <input
                    type="password"
                    class="form-control"
                    id="password"
                    name="password"
                    value="password"
                    placeholder="Enter password"
                    autocomplete="current-password"
                    required
                >
                <span class="field-hint">Pre-filled with demo credentials (<code>admin</code> / <code>password</code>).</span>
            </div>

            <button type="submit" class="btn btn-primary btn-block" style="padding:.72rem 1rem;">
                Sign In to Portal
            </button>
        </form>

        <div style="margin-top:1.15rem;padding:.85rem;background:var(--surface-muted);border:1px solid var(--border);border-radius:var(--radius-sm);display:flex;justify-content:space-between;align-items:center;gap:.75rem;flex-wrap:wrap;">
            <span style="font-size:.86rem;color:var(--text-muted);">Are you a new patient? Create your own login &amp; password.</span>
            <a href="register.php" class="btn btn-outline btn-sm">Register New Patient</a>
        </div>

        <div style="margin-top:1.15rem;padding-top:1rem;border-top:1px solid var(--border);">
            <div style="font-size:.78rem;font-weight:700;color:var(--text-subtle);text-transform:uppercase;letter-spacing:.05em;margin-bottom:.5rem;">
                Demo Credentials Reference (Password: <code>password</code>)
            </div>
            <div class="table-responsive">
                <table class="table" style="font-size:.81rem;">
                    <thead>
                    <tr>
                        <th>Role</th>
                        <th>Username</th>
                        <th>Password</th>
                    </tr>
                    </thead>
                    <tbody>
                    <?php foreach ($demoAccounts as $acc): ?>
                        <tr>
                            <td><span class="badge <?= e(role_badge_class($acc['role'])) ?>"><?= e($acc['role']) ?></span></td>
                            <td class="mono"><?= e($acc['username']) ?></td>
                            <td class="mono"><?= e($acc['password']) ?></td>
                        </tr>
                    <?php endforeach; ?>
                    <tr>
                        <td><span class="badge badge-patient">Patient #2</span></td>
                        <td class="mono">priya</td>
                        <td class="mono">password</td>
                    </tr>
                    </tbody>
                </table>
            </div>
        </div>
    </section>
</div>
<script src="assets/js/validation.js"></script>
</body>
</html>
