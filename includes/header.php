<?php
/**
 * Shared Application Shell Header & Navigation
 */

declare(strict_types=1);

require_once __DIR__ . '/auth.php';
require_login();

$user = current_user();
$role = current_role();
$currentPage = basename($_SERVER['PHP_SELF'] ?? 'dashboard.php');
$pageTitle = $pageTitle ?? 'Dashboard';
$flash = get_flash();
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= e($pageTitle) ?> — MediCare Health Checkup System</title>
    <link rel="stylesheet" href="assets/css/style.css">
</head>
<body>
<div class="app-shell">
    <aside class="sidebar" id="sidebar" aria-label="Primary navigation">
        <div class="sidebar-brand">
            <div class="brand-logo" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
                </svg>
            </div>
            <div>
                <div class="brand-title">MediCare EHR</div>
                <div class="brand-subtitle">Checkup Record System</div>
            </div>
        </div>

        <nav class="sidebar-nav">
            <div class="nav-section-label">Overview</div>
            <a href="dashboard.php" class="nav-link <?= $currentPage === 'dashboard.php' ? 'active' : '' ?>">
                <span class="nav-icon" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>
                </span>
                <span>Dashboard</span>
            </a>

            <?php if (has_permission('patients_view')): ?>
                <div class="nav-section-label">Clinical Records</div>
                <a href="patients.php" class="nav-link <?= $currentPage === 'patients.php' ? 'active' : '' ?>">
                    <span class="nav-icon" aria-hidden="true">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                    </span>
                    <span><?= has_permission('patients_manage') ? 'Patients & Registration' : 'Patient Directory' ?></span>
                </a>
            <?php endif; ?>

            <?php if (has_permission('checkups_view')): ?>
                <a href="checkups.php" class="nav-link <?= $currentPage === 'checkups.php' ? 'active' : '' ?>">
                    <span class="nav-icon" aria-hidden="true">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>
                    </span>
                    <span><?= has_permission('checkups_manage') ? 'Checkup & Vitals Entry' : (has_permission('checkups_book') ? 'Book & View Checkups' : 'Checkup Records') ?></span>
                </a>
            <?php endif; ?>

            <?php if (has_permission('patient_portal')): ?>
                <div class="nav-section-label">My Health Portal</div>
                <a href="patient_profile.php" class="nav-link <?= $currentPage === 'patient_profile.php' ? 'active' : '' ?>">
                    <span class="nav-icon" aria-hidden="true">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                    </span>
                    <span>My Profile &amp; Intake</span>
                </a>
            <?php endif; ?>

            <?php if (has_permission('tests_view')): ?>
                <a href="test_results.php" class="nav-link <?= $currentPage === 'test_results.php' ? 'active' : '' ?>">
                    <span class="nav-icon" aria-hidden="true">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 3h6"/><path d="M10 3v5.4a2 2 0 0 1-.4 1.2L4.2 17a2 2 0 0 0 1.6 3.2h12.4a2 2 0 0 0 1.6-3.2l-5.4-7.4A2 2 0 0 1 14 8.4V3"/><path d="M7 14h10"/></svg>
                    </span>
                    <span><?= has_permission('tests_manage') ? 'Lab & Test Results' : 'Lab Results View' ?></span>
                </a>
            <?php endif; ?>

            <?php if (has_permission('history_view_all') || has_permission('history_view_own')): ?>
                <a href="history.php" class="nav-link <?= $currentPage === 'history.php' ? 'active' : '' ?>">
                    <span class="nav-icon" aria-hidden="true">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                    </span>
                    <span><?= has_permission('history_view_all') ? 'Search & Visit History' : 'My Checkup History' ?></span>
                </a>
            <?php endif; ?>

            <?php if (has_permission('doctors_view')): ?>
                <div class="nav-section-label">Administration</div>
                <a href="doctors.php" class="nav-link <?= $currentPage === 'doctors.php' ? 'active' : '' ?>">
                    <span class="nav-icon" aria-hidden="true">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3"/><path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4"/><circle cx="20" cy="10" r="2"/></svg>
                    </span>
                    <span><?= has_permission('doctors_manage') ? 'Doctors & Staff' : 'Doctors Directory' ?></span>
                </a>
            <?php endif; ?>
        </nav>

        <div class="sidebar-footer">
            <div class="user-card">
                <div class="user-avatar" aria-hidden="true"><?= e(strtoupper(substr($user['full_name'], 0, 1))) ?></div>
                <div class="user-meta">
                    <div class="user-name"><?= e($user['full_name']) ?></div>
                    <span class="badge <?= e(role_badge_class($role)) ?>"><?= e($role) ?></span>
                </div>
            </div>
            <a href="logout.php" class="btn btn-outline btn-sm btn-block">Sign Out / Switch Role</a>
        </div>
    </aside>

    <div class="sidebar-backdrop" id="sidebarBackdrop"></div>

    <div class="main-wrapper">
        <header class="topbar no-print">
            <div class="topbar-left">
                <button type="button" class="menu-toggle" id="menuToggle" aria-label="Toggle navigation menu">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
                </button>
                <div>
                    <h1 class="page-heading"><?= e($pageTitle) ?></h1>
                    <?php if (!empty($pageSubtitle)): ?>
                        <p class="page-subheading"><?= e($pageSubtitle) ?></p>
                    <?php endif; ?>
                </div>
            </div>
            <div class="topbar-right">
                <span class="role-pill badge <?= e(role_badge_class($role)) ?>">
                    Role: <?= e($role) ?>
                </span>
                <span class="project-tag">SEPM AAT-2 &middot; 1MJ24CD044</span>
            </div>
        </header>

        <main class="main-content">
            <?php if ($flash): ?>
                <div class="alert alert-<?= e($flash['type']) ?> no-print" role="alert">
                    <span><?= e($flash['message']) ?></span>
                    <button type="button" class="alert-close" onclick="this.parentElement.remove()" aria-label="Dismiss message">&times;</button>
                </div>
            <?php endif; ?>
