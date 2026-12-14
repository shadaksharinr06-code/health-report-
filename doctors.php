<?php
/**
 * Doctors Directory & Admin Management
 */

declare(strict_types=1);

require_once __DIR__ . '/config/db.php';
require_once __DIR__ . '/includes/auth.php';

require_permission('doctors_view');

$pdo = get_db();
$canManage = has_permission('doctors_manage');

$pageTitle = $canManage ? 'Doctors & Staff Management' : 'Doctors Directory';
$pageSubtitle = 'Registered physicians and clinical specializations';

$errors = [];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!$canManage) {
        http_response_code(403);
        set_flash('error', 'Only Admin can add or remove doctors.');
        header('Location: doctors.php');
        exit;
    }

    verify_csrf();
    $action = $_POST['action'] ?? 'create';

    if ($action === 'delete') {
        $docId = trim($_POST['doctor_id'] ?? '');
        $chk = $pdo->prepare('SELECT COUNT(*) FROM checkup WHERE doctor_id = :did');
        $chk->execute(['did' => $docId]);
        if ((int) $chk->fetchColumn() > 0) {
            set_flash('warning', 'Cannot delete doctor ' . $docId . ' because checkups are linked to this doctor.');
        } else {
            $del = $pdo->prepare('DELETE FROM doctor WHERE doctor_id = :did');
            $del->execute(['did' => $docId]);
            set_flash('success', 'Doctor ' . $docId . ' deleted.');
        }
        header('Location: doctors.php');
        exit;
    }

    $doctorId = strtoupper(trim($_POST['doctor_id'] ?? ''));
    $name = trim($_POST['name'] ?? '');
    $specialization = trim($_POST['specialization'] ?? '');
    $email = trim($_POST['email'] ?? '');

    if (!preg_match('/^[A-Za-z0-9\-]{3,20}$/', $doctorId)) {
        $errors[] = 'Doctor ID must be 3–20 characters (e.g., DOC-105).';
    }
    if (mb_strlen($name) < 2 || mb_strlen($name) > 100) {
        $errors[] = 'Doctor name is required (2–100 characters).';
    }
    if (mb_strlen($specialization) < 2 || mb_strlen($specialization) > 100) {
        $errors[] = 'Specialization is required.';
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $errors[] = 'Please provide a valid email address.';
    }

    if (empty($errors)) {
        $dup = $pdo->prepare('SELECT COUNT(*) FROM doctor WHERE doctor_id = :did OR email = :email');
        $dup->execute(['did' => $doctorId, 'email' => $email]);
        if ((int) $dup->fetchColumn() > 0) {
            $errors[] = 'A doctor with that ID or email already exists.';
        } else {
            $ins = $pdo->prepare(
                'INSERT INTO doctor (doctor_id, name, specialization, email)
                 VALUES (:did, :name, :spec, :email)'
            );
            $ins->execute([
                'did'   => $doctorId,
                'name'  => $name,
                'spec'  => $specialization,
                'email' => $email,
            ]);
            set_flash('success', 'Doctor "' . $name . '" added.');
            header('Location: doctors.php');
            exit;
        }
    }
}

$doctors = $pdo->query(
    'SELECT d.*, COUNT(c.checkup_id) AS checkup_count
     FROM doctor d
     LEFT JOIN checkup c ON c.doctor_id = d.doctor_id
     GROUP BY d.doctor_id, d.name, d.specialization, d.email
     ORDER BY d.doctor_id ASC'
)->fetchAll();

// Suggest next DOC-xxx ID
$maxDocNum = 100;
foreach ($doctors as $doc) {
    if (preg_match('/^DOC-(\d+)$/', $doc['doctor_id'], $m)) {
        $maxDocNum = max($maxDocNum, (int) $m[1]);
    }
}
$suggestedDocId = 'DOC-' . ($maxDocNum + 1);

require_once __DIR__ . '/includes/header.php';
?>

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

<div class="<?= $canManage ? 'grid-sidebar-form' : '' ?>">
    <?php if ($canManage): ?>
        <section class="card">
            <div class="card-header">
                <div>
                    <h2 class="card-title">Add Doctor</h2>
                    <p class="card-subtitle">Admin-only physician registration</p>
                </div>
            </div>
            <div class="card-body">
                <form method="post" action="doctors.php" id="doctorForm" novalidate>
                    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                    <input type="hidden" name="action" value="create">

                    <div class="form-group">
                        <label class="form-label" for="doctor_id">Doctor ID <span class="required-star">*</span></label>
                        <input type="text" class="form-control mono" id="doctor_id" name="doctor_id" value="<?= e($_POST['doctor_id'] ?? $suggestedDocId) ?>" required>
                    </div>

                    <div class="form-group">
                        <label class="form-label" for="doc_name">Full Name <span class="required-star">*</span></label>
                        <input type="text" class="form-control" id="doc_name" name="name" value="<?= e($_POST['name'] ?? '') ?>" placeholder="e.g., Dr. Siddharth Verma" required>
                    </div>

                    <div class="form-group">
                        <label class="form-label" for="specialization">Specialization <span class="required-star">*</span></label>
                        <input type="text" class="form-control" id="specialization" name="specialization" value="<?= e($_POST['specialization'] ?? '') ?>" placeholder="e.g., Orthopedics" required>
                    </div>

                    <div class="form-group">
                        <label class="form-label" for="email">Email Address <span class="required-star">*</span></label>
                        <input type="email" class="form-control" id="email" name="email" value="<?= e($_POST['email'] ?? '') ?>" placeholder="doctor@medicare-clinic.local" required>
                    </div>

                    <button type="submit" class="btn btn-primary btn-block">Add Doctor</button>
                </form>
            </div>
        </section>
    <?php endif; ?>

    <section class="card">
        <div class="card-header">
            <div>
                <h2 class="card-title">Registered Doctors (<?= count($doctors) ?>)</h2>
                <p class="card-subtitle">Normalized physician directory</p>
            </div>
        </div>
        <div class="card-body" style="padding:0;">
            <div class="table-responsive">
                <table class="table">
                    <thead>
                    <tr>
                        <th>Doctor ID</th>
                        <th>Name</th>
                        <th>Specialization</th>
                        <th>Email</th>
                        <th>Checkups</th>
                        <?php if ($canManage): ?>
                            <th>Actions</th>
                        <?php endif; ?>
                    </tr>
                    </thead>
                    <tbody>
                    <?php foreach ($doctors as $d): ?>
                        <tr>
                            <td class="mono"><strong><?= e($d['doctor_id']) ?></strong></td>
                            <td><strong><?= e($d['name']) ?></strong></td>
                            <td><span class="badge badge-doctor"><?= e($d['specialization']) ?></span></td>
                            <td class="mono"><?= e($d['email']) ?></td>
                            <td><?= e((string) $d['checkup_count']) ?></td>
                            <?php if ($canManage): ?>
                                <td>
                                    <?php if ((int) $d['checkup_count'] === 0): ?>
                                        <form method="post" action="doctors.php" style="display:inline;" onsubmit="return confirm('Delete doctor <?= e($d['doctor_id']) ?>?');">
                                            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                                            <input type="hidden" name="action" value="delete">
                                            <input type="hidden" name="doctor_id" value="<?= e($d['doctor_id']) ?>">
                                            <button type="submit" class="btn btn-danger btn-sm">Delete</button>
                                        </form>
                                    <?php else: ?>
                                        <span style="font-size:.78rem;color:var(--text-subtle);">In use</span>
                                    <?php endif; ?>
                                </td>
                            <?php endif; ?>
                        </tr>
                    <?php endforeach; ?>
                    </tbody>
                </table>
            </div>
        </div>
    </section>
</div>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
