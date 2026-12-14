<?php
/**
 * Lab / Test Results Entry & Ledger
 * Supports adding one or more test_result rows linked to a checkup_id.
 */

declare(strict_types=1);

require_once __DIR__ . '/config/db.php';
require_once __DIR__ . '/includes/auth.php';

require_permission('tests_view');

$pdo = get_db();
$canManage = has_permission('tests_manage');

$pageTitle = $canManage ? 'Lab & Test Results Entry' : 'Lab Test Results';
$pageSubtitle = 'Attach one or more diagnostic test results to a recorded checkup';

$errors = [];
$selectedCheckupId = (int) ($_GET['checkup_id'] ?? ($_POST['checkup_id'] ?? 0));

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!$canManage) {
        http_response_code(403);
        set_flash('error', 'Only Lab Technician and Admin roles can add or remove test results.');
        header('Location: test_results.php');
        exit;
    }

    verify_csrf();
    $action = $_POST['action'] ?? 'add_batch';

    if ($action === 'delete') {
        $resultId = (int) ($_POST['result_id'] ?? 0);
        if ($resultId > 0) {
            $delStmt = $pdo->prepare('DELETE FROM test_result WHERE result_id = :rid');
            $delStmt->execute(['rid' => $resultId]);
            set_flash('success', 'Test result #' . $resultId . ' deleted.');
        }
        header('Location: test_results.php');
        exit;
    }

    $checkupId = (int) ($_POST['checkup_id'] ?? 0);
    $testNames = $_POST['test_name'] ?? [];
    $resultValues = $_POST['result_value'] ?? [];
    $units = $_POST['unit'] ?? [];

    if ($checkupId <= 0) {
        $errors[] = 'Please select a valid Checkup ID.';
    } else {
        $chkExists = $pdo->prepare('SELECT COUNT(*) FROM checkup WHERE checkup_id = :cid');
        $chkExists->execute(['cid' => $checkupId]);
        if ((int) $chkExists->fetchColumn() === 0) {
            $errors[] = 'Selected checkup #' . $checkupId . ' does not exist.';
        }
    }

    $rowsToInsert = [];
    if (!is_array($testNames) || count($testNames) === 0) {
        $errors[] = 'Please provide at least one test result row.';
    } else {
        $count = count($testNames);
        for ($i = 0; $i < $count; $i++) {
            $tName = trim((string) ($testNames[$i] ?? ''));
            $tVal = trim((string) ($resultValues[$i] ?? ''));
            $tUnit = trim((string) ($units[$i] ?? ''));

            if ($tName === '' || mb_strlen($tName) < 2) {
                $errors[] = 'Row ' . ($i + 1) . ': Test name is required (at least 2 characters).';
            }
            if ($tVal === '') {
                $errors[] = 'Row ' . ($i + 1) . ': Result value is required.';
            }
            if ($tUnit === '') {
                $errors[] = 'Row ' . ($i + 1) . ': Unit is required (e.g., mg/dL, %, g/dL).';
            }
            $rowsToInsert[] = [
                'test_name'    => $tName,
                'result_value' => $tVal,
                'unit'         => $tUnit,
            ];
        }
    }

    if (empty($errors)) {
        $pdo->beginTransaction();
        try {
            $ins = $pdo->prepare(
                'INSERT INTO test_result (checkup_id, test_name, result_value, unit)
                 VALUES (:cid, :tname, :rval, :unit)'
            );
            foreach ($rowsToInsert as $item) {
                $ins->execute([
                    'cid'   => $checkupId,
                    'tname' => $item['test_name'],
                    'rval'  => $item['result_value'],
                    'unit'  => $item['unit'],
                ]);
            }
            $pdo->commit();
            set_flash(
                'success',
                count($rowsToInsert) . ' lab test result(s) saved for Checkup #' . $checkupId . '.'
            );
            header('Location: test_results.php?checkup_id=' . $checkupId);
            exit;
        } catch (Throwable $e) {
            $pdo->rollBack();
            $errors[] = 'Database error while saving test results.';
        }
    }
}

$checkupsDropdown = $pdo->query(
    'SELECT c.checkup_id, c.checkup_date, p.patient_id, p.name AS patient_name, d.name AS doctor_name
     FROM checkup c
     JOIN patient p ON p.patient_id = c.patient_id
     JOIN doctor d ON d.doctor_id = c.doctor_id
     ORDER BY c.checkup_date DESC, c.checkup_id DESC'
)->fetchAll();

$filterCheckup = (int) ($_GET['checkup_id'] ?? 0);
$sql = 'SELECT tr.*, c.checkup_date, p.patient_id, p.name AS patient_name, d.name AS doctor_name
        FROM test_result tr
        JOIN checkup c ON c.checkup_id = tr.checkup_id
        JOIN patient p ON p.patient_id = c.patient_id
        JOIN doctor d ON d.doctor_id = c.doctor_id';
$params = [];
if ($filterCheckup > 0) {
    $sql .= ' WHERE tr.checkup_id = :cid';
    $params['cid'] = $filterCheckup;
}
$sql .= ' ORDER BY tr.result_id DESC';

$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$resultsList = $stmt->fetchAll();

require_once __DIR__ . '/includes/header.php';
?>

<?php if (!empty($errors)): ?>
    <div class="alert alert-error" role="alert">
        <div>
            <strong>Could not save test results:</strong>
            <ul style="margin:.35rem 0 0 1.1rem;padding:0;">
                <?php foreach ($errors as $err): ?>
                    <li><?= e($err) ?></li>
                <?php endforeach; ?>
            </ul>
        </div>
    </div>
<?php endif; ?>

<?php if ($canManage): ?>
    <section class="card">
        <div class="card-header">
            <div>
                <h2 class="card-title">Add Lab / Test Results</h2>
                <p class="card-subtitle">Link one or more test measurements to a Checkup ID</p>
            </div>
            <button type="button" class="btn btn-outline btn-sm" id="addTestRowBtn">+ Add Another Test Row</button>
        </div>
        <div class="card-body">
            <form method="post" action="test_results.php" id="testResultForm" novalidate>
                <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                <input type="hidden" name="action" value="add_batch">

                <div class="form-group">
                    <label class="form-label" for="checkup_id">Linked Checkup Record <span class="required-star">*</span></label>
                    <select class="form-control" id="checkup_id" name="checkup_id" required>
                        <option value="">-- Select Checkup (ID &middot; Patient &middot; Date) --</option>
                        <?php foreach ($checkupsDropdown as $chk): ?>
                            <option value="<?= e((string) $chk['checkup_id']) ?>" <?= $selectedCheckupId === (int) $chk['checkup_id'] ? 'selected' : '' ?>>
                                #<?= e((string) $chk['checkup_id']) ?> &mdash; <?= e($chk['patient_name']) ?> (<?= e($chk['patient_id']) ?>) &middot; <?= e(format_date($chk['checkup_date'])) ?> &middot; <?= e($chk['doctor_name']) ?>
                            </option>
                        <?php endforeach; ?>
                    </select>
                </div>

                <div id="testRowsContainer">
                    <div class="test-row">
                        <div class="form-group" style="margin-bottom:0;">
                            <label class="form-label">Test Name <span class="required-star">*</span></label>
                            <input type="text" class="form-control" name="test_name[]" placeholder="e.g., Hemoglobin" required>
                        </div>
                        <div class="form-group" style="margin-bottom:0;">
                            <label class="form-label">Result Value <span class="required-star">*</span></label>
                            <input type="text" class="form-control mono" name="result_value[]" placeholder="e.g., 13.8" required>
                        </div>
                        <div class="form-group" style="margin-bottom:0;">
                            <label class="form-label">Unit <span class="required-star">*</span></label>
                            <input type="text" class="form-control" name="unit[]" placeholder="e.g., g/dL" required>
                        </div>
                        <div style="padding-top:1.75rem;">
                            <button type="button" class="btn btn-danger btn-sm remove-test-row" title="Remove row">Remove</button>
                        </div>
                    </div>
                </div>

                <div class="actions-row" style="justify-content:space-between;margin-top:.75rem;">
                    <div style="font-size:.82rem;color:var(--text-subtle);">
                        Common tests: <em>Fasting Blood Glucose (mg/dL), HbA1c (%), Hemoglobin (g/dL), Total Cholesterol (mg/dL), TSH (mIU/L)</em>
                    </div>
                    <button type="submit" class="btn btn-primary">Save Lab Test Results</button>
                </div>
            </form>
        </div>
    </section>
<?php endif; ?>

<section class="card">
    <div class="card-header">
        <div>
            <h2 class="card-title">
                Recorded Lab Results (<?= count($resultsList) ?>)
                <?= $filterCheckup > 0 ? 'for Checkup #' . e((string) $filterCheckup) : '' ?>
            </h2>
            <p class="card-subtitle">All diagnostic test entries linked to checkups</p>
        </div>
        <?php if ($filterCheckup > 0): ?>
            <a href="test_results.php" class="btn btn-outline btn-sm">Show All Checkups</a>
        <?php endif; ?>
    </div>
    <div class="card-body" style="padding:0;">
        <?php if (empty($resultsList)): ?>
            <div class="empty-state">No lab test results recorded for this selection yet.</div>
        <?php else: ?>
            <div class="table-responsive">
                <table class="table">
                    <thead>
                    <tr>
                        <th>Result ID</th>
                        <th>Checkup</th>
                        <th>Patient</th>
                        <th>Test Name</th>
                        <th>Result Value</th>
                        <th>Unit</th>
                        <th>Actions</th>
                    </tr>
                    </thead>
                    <tbody>
                    <?php foreach ($resultsList as $r): ?>
                        <tr>
                            <td class="mono">#<?= e((string) $r['result_id']) ?></td>
                            <td>
                                <span class="mono"><strong>#<?= e((string) $r['checkup_id']) ?></strong></span><br>
                                <small style="color:var(--text-subtle);"><?= e(format_date($r['checkup_date'])) ?></small>
                            </td>
                            <td>
                                <strong><?= e($r['patient_name']) ?></strong>
                                <div class="mono" style="font-size:.76rem;color:var(--text-subtle);"><?= e($r['patient_id']) ?></div>
                            </td>
                            <td><strong><?= e($r['test_name']) ?></strong></td>
                            <td class="mono"><strong><?= e($r['result_value']) ?></strong></td>
                            <td><?= e($r['unit']) ?></td>
                            <td>
                                <div class="actions-row" style="gap:.35rem;">
                                    <a href="history.php?patient_id=<?= urlencode($r['patient_id']) ?>" class="btn btn-outline btn-sm">Patient History</a>
                                    <?php if ($canManage): ?>
                                        <form method="post" action="test_results.php" style="display:inline;" onsubmit="return confirm('Delete test result #<?= e((string) $r['result_id']) ?>?');">
                                            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                                            <input type="hidden" name="action" value="delete">
                                            <input type="hidden" name="result_id" value="<?= e((string) $r['result_id']) ?>">
                                            <button type="submit" class="btn btn-danger btn-sm">Delete</button>
                                        </form>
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

<?php require_once __DIR__ . '/includes/footer.php'; ?>
