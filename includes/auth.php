<?php
/**
 * Authentication, Session, RBAC, and Utility Helpers
 */

declare(strict_types=1);

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

/**
 * Role capability matrix for clear, consistent access control.
 */
const ROLE_PERMISSIONS = [
    'Admin' => [
        'dashboard',
        'patients_view',
        'patients_manage',
        'doctors_view',
        'doctors_manage',
        'checkups_view',
        'checkups_manage',
        'tests_view',
        'tests_manage',
        'history_view_all',
        'users_view',
    ],
    'Receptionist' => [
        'dashboard',
        'patients_view',
        'patients_manage',
        'doctors_view',
        'checkups_view',
        'history_view_all',
    ],
    'Doctor' => [
        'dashboard',
        'patients_view',
        'doctors_view',
        'checkups_view',
        'checkups_manage',
        'tests_view',
        'history_view_all',
    ],
    'Lab Technician' => [
        'dashboard',
        'patients_view',
        'checkups_view',
        'tests_view',
        'tests_manage',
        'history_view_all',
    ],
    'Patient' => [
        'dashboard',
        'history_view_own',
    ],
];

function e(?string $value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
}

function is_logged_in(): bool
{
    return isset($_SESSION['user']) && is_array($_SESSION['user']);
}

function current_user(): ?array
{
    return is_logged_in() ? $_SESSION['user'] : null;
}

function current_role(): string
{
    return $_SESSION['user']['role'] ?? '';
}

function has_permission(string $permission): bool
{
    $role = current_role();
    if ($role === '' || !isset(ROLE_PERMISSIONS[$role])) {
        return false;
    }
    return in_array($permission, ROLE_PERMISSIONS[$role], true);
}

function require_login(): void
{
    if (!is_logged_in()) {
        set_flash('warning', 'Please sign in to access that page.');
        header('Location: index.php');
        exit;
    }
}

function require_permission(string $permission): void
{
    require_login();
    if (!has_permission($permission)) {
        http_response_code(403);
        set_flash('error', 'Access denied: your current role (' . current_role() . ') does not have permission for this action.');
        header('Location: dashboard.php');
        exit;
    }
}

function set_flash(string $type, string $message): void
{
    $_SESSION['flash'] = [
        'type'    => $type,
        'message' => $message,
    ];
}

function get_flash(): ?array
{
    if (!isset($_SESSION['flash'])) {
        return null;
    }
    $flash = $_SESSION['flash'];
    unset($_SESSION['flash']);
    return $flash;
}

function csrf_token(): string
{
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function verify_csrf(): void
{
    $submitted = $_POST['csrf_token'] ?? '';
    $stored = $_SESSION['csrf_token'] ?? '';
    if ($submitted === '' || $stored === '' || !hash_equals($stored, $submitted)) {
        http_response_code(400);
        set_flash('error', 'Invalid or expired security token. Please try submitting the form again.');
        header('Location: ' . ($_SERVER['REQUEST_URI'] ?? 'dashboard.php'));
        exit;
    }
}

/**
 * Dynamically calculates age in years from a YYYY-MM-DD date of birth.
 */
function calculate_age(string $dob): ?int
{
    try {
        $birthDate = new DateTimeImmutable($dob);
        $today = new DateTimeImmutable('today');
        if ($birthDate > $today) {
            return null;
        }
        return $birthDate->diff($today)->y;
    } catch (Throwable $e) {
        return null;
    }
}

/**
 * Formats a date string nicely for clinical display.
 */
function format_date(?string $dateStr): string
{
    if ($dateStr === null || $dateStr === '') {
        return '—';
    }
    try {
        return (new DateTimeImmutable($dateStr))->format('d M Y');
    } catch (Throwable $e) {
        return e($dateStr);
    }
}

/**
 * Returns CSS badge class for a role.
 */
function role_badge_class(string $role): string
{
    return match ($role) {
        'Admin'          => 'badge-admin',
        'Doctor'         => 'badge-doctor',
        'Receptionist'   => 'badge-receptionist',
        'Lab Technician' => 'badge-lab',
        'Patient'        => 'badge-patient',
        default          => 'badge-neutral',
    };
}
