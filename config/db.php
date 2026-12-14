<?php
/**
 * Database Connection Configuration (PDO MySQL)
 * Health Checkup Record Management System - SEPM AAT-2 (USN: 1MJ24CD044)
 */

declare(strict_types=1);

define('DB_HOST', getenv('HEALTH_DB_HOST') ?: '127.0.0.1');
define('DB_PORT', getenv('HEALTH_DB_PORT') ?: '3306');
define('DB_NAME', getenv('HEALTH_DB_NAME') ?: 'health_checkup_db');
define('DB_USER', getenv('HEALTH_DB_USER') ?: 'root');
define('DB_PASS', getenv('HEALTH_DB_PASS') ?: '');

/**
 * Returns a shared PDO instance connected to the MySQL database.
 */
function get_db(): PDO
{
    static $pdo = null;

    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $dsn = sprintf(
        'mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
        DB_HOST,
        DB_PORT,
        DB_NAME
    );

    $options = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ];

    try {
        $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
    } catch (PDOException $e) {
        http_response_code(500);
        $safeMsg = htmlspecialchars($e->getMessage(), ENT_QUOTES, 'UTF-8');
        echo '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Database Connection Error</title>';
        echo '<style>body{font-family:system-ui,-apple-system,sans-serif;background:#f8fafc;color:#0f172a;padding:2rem;}';
        echo '.box{max-width:640px;margin:3rem auto;background:#fff;border:1px solid #cbd5e1;border-radius:12px;padding:2rem;box-shadow:0 4px 16px rgba(15,23,42,.06);}';
        echo 'h1{color:#b91c1c;margin-top:0;font-size:1.25rem;}code{background:#f1f5f9;padding:.15rem .4rem;border-radius:4px;}</style></head><body>';
        echo '<div class="box"><h1>Database Connection Failed</h1>';
        echo '<p>Could not connect to MySQL database <code>' . htmlspecialchars(DB_NAME, ENT_QUOTES, 'UTF-8') . '</code>.</p>';
        echo '<p><strong>Checklist:</strong></p><ol>';
        echo '<li>Ensure MySQL is running in XAMPP / LAMP.</li>';
        echo '<li>Import <code>database.sql</code> via phpMyAdmin or MySQL CLI.</li>';
        echo '<li>Verify credentials in <code>config/db.php</code>.</li></ol>';
        echo '<p style="color:#64748b;font-size:.875rem;">Details: ' . $safeMsg . '</p></div></body></html>';
        exit;
    }

    return $pdo;
}
