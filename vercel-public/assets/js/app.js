/**
 * MediCare EHR — Interactive Vercel Cloud Demo
 * Health Checkup Record Management System (SEPM AAT-2 | USN: 1MJ24CD044)
 *
 * Mirrors the exact schema, role-based access control, dynamic age calculation,
 * validation rules, and seed data of the PHP + MySQL implementation.
 */

(function () {
    'use strict';

    const STORAGE_KEY = 'medicare_ehr_demo_v1';
    const SESSION_KEY = 'medicare_ehr_session_v1';

    const ROLE_PERMISSIONS = {
        Admin: [
            'dashboard', 'patients_view', 'patients_manage',
            'doctors_view', 'doctors_manage', 'checkups_view', 'checkups_manage',
            'tests_view', 'tests_manage', 'history_view_all'
        ],
        Receptionist: [
            'dashboard', 'patients_view', 'patients_manage',
            'doctors_view', 'checkups_view', 'history_view_all'
        ],
        Doctor: [
            'dashboard', 'patients_view', 'doctors_view',
            'checkups_view', 'checkups_manage', 'tests_view', 'history_view_all'
        ],
        'Lab Technician': [
            'dashboard', 'patients_view', 'checkups_view',
            'tests_view', 'tests_manage', 'history_view_all'
        ],
        Patient: ['dashboard', 'history_view_own']
    };

    const DEMO_ACCOUNTS = [
        { user_id: 1, username: 'admin', password: 'password', full_name: 'System Administrator', role: 'Admin', linked_doctor_id: null, linked_patient_id: null, desc: 'Full access: manage doctors, patients, checkups & lab tests' },
        { user_id: 2, username: 'reception', password: 'password', full_name: 'Kavya Sharma (Front Desk)', role: 'Receptionist', linked_doctor_id: null, linked_patient_id: null, desc: 'Register & update patients, view follow-ups & history' },
        { user_id: 3, username: 'doctor', password: 'password', full_name: 'Dr. Ananya Rao', role: 'Doctor', linked_doctor_id: 'DOC-101', linked_patient_id: null, desc: 'Record checkups, vitals, diagnosis & next visit dates' },
        { user_id: 4, username: 'labtech', password: 'password', full_name: 'Suresh Babu (Lab Tech)', role: 'Lab Technician', linked_doctor_id: null, linked_patient_id: null, desc: 'Enter & manage lab test results linked to checkups' },
        { user_id: 5, username: 'patient', password: 'password', full_name: 'Aarav Sharma', role: 'Patient', linked_doctor_id: null, linked_patient_id: 'PAT-1001', desc: 'View personal checkup history, vitals & lab reports (Aarav Sharma)' }
    ];

    function offsetISO(daysDelta) {
        const d = new Date();
        d.setDate(d.getDate() + daysDelta);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    function todayISO() {
        return offsetISO(0);
    }

    function createSeedData() {
        return {
            nextCheckupId: 1008,
            nextResultId: 5015,
            doctors: [
                { doctor_id: 'DOC-101', name: 'Dr. Ananya Rao', specialization: 'General Medicine', email: 'ananya.rao@medicare-clinic.local' },
                { doctor_id: 'DOC-102', name: 'Dr. Vikram Sethi', specialization: 'Cardiology', email: 'vikram.sethi@medicare-clinic.local' },
                { doctor_id: 'DOC-103', name: 'Dr. Meera Nair', specialization: 'Endocrinology', email: 'meera.nair@medicare-clinic.local' },
                { doctor_id: 'DOC-104', name: 'Dr. Rohan Kulkarni', specialization: 'Pulmonology', email: 'rohan.kulkarni@medicare-clinic.local' }
            ],
            patients: [
                { patient_id: 'PAT-1001', name: 'Aarav Sharma', date_of_birth: '1991-04-18', gender: 'Male', phone: '9845011223' },
                { patient_id: 'PAT-1002', name: 'Priya Deshmukh', date_of_birth: '1986-11-05', gender: 'Female', phone: '9880234567' },
                { patient_id: 'PAT-1003', name: 'Karthik Reddy', date_of_birth: '1974-07-22', gender: 'Male', phone: '9900147852' },
                { patient_id: 'PAT-1004', name: 'Sneha Iyer', date_of_birth: '1998-02-14', gender: 'Female', phone: '9741258963' },
                { patient_id: 'PAT-1005', name: 'Mohammed Farhan', date_of_birth: '1965-09-30', gender: 'Male', phone: '9611369258' },
                { patient_id: 'PAT-1006', name: 'Divya Menon', date_of_birth: '2003-06-12', gender: 'Female', phone: '9844785123' }
            ],
            checkups: [
                { checkup_id: 1001, patient_id: 'PAT-1001', doctor_id: 'DOC-101', checkup_date: offsetISO(-45), blood_pressure: '126/82', weight_kg: 74.5, diagnosis: 'Mild seasonal upper respiratory tract infection; advised hydration and rest.', next_visit_date: offsetISO(-31) },
                { checkup_id: 1002, patient_id: 'PAT-1001', doctor_id: 'DOC-101', checkup_date: offsetISO(-10), blood_pressure: '118/78', weight_kg: 73.8, diagnosis: 'Routine follow-up: symptoms fully resolved, vitals stable.', next_visit_date: offsetISO(20) },
                { checkup_id: 1003, patient_id: 'PAT-1002', doctor_id: 'DOC-103', checkup_date: offsetISO(-30), blood_pressure: '132/84', weight_kg: 65.2, diagnosis: 'Borderline HbA1c and mild hypothyroidism; started lifestyle and dietary guidance.', next_visit_date: offsetISO(5) },
                { checkup_id: 1004, patient_id: 'PAT-1003', doctor_id: 'DOC-102', checkup_date: offsetISO(-18), blood_pressure: '148/94', weight_kg: 84.0, diagnosis: 'Stage 2 hypertension and dyslipidemia; prescribed antihypertensive regimen and low-sodium diet.', next_visit_date: offsetISO(3) },
                { checkup_id: 1005, patient_id: 'PAT-1004', doctor_id: 'DOC-101', checkup_date: offsetISO(-7), blood_pressure: '112/72', weight_kg: 55.4, diagnosis: 'Mild iron-deficiency anemia; prescribed oral iron supplementation for 8 weeks.', next_visit_date: offsetISO(14) },
                { checkup_id: 1006, patient_id: 'PAT-1005', doctor_id: 'DOC-104', checkup_date: offsetISO(-5), blood_pressure: '136/86', weight_kg: 78.6, diagnosis: 'Chronic allergic bronchitis; spirometry normal, prescribed inhaled bronchodilator.', next_visit_date: offsetISO(10) },
                { checkup_id: 1007, patient_id: 'PAT-1006', doctor_id: 'DOC-101', checkup_date: offsetISO(0), blood_pressure: '114/74', weight_kg: 58.0, diagnosis: 'Annual preventive wellness checkup; all baseline parameters within normal limits.', next_visit_date: offsetISO(180) }
            ],
            test_results: [
                { result_id: 5001, checkup_id: 1001, test_name: 'Complete Blood Count (WBC)', result_value: '9.4', unit: '10^3/uL' },
                { result_id: 5002, checkup_id: 1001, test_name: 'C-Reactive Protein (CRP)', result_value: '6.2', unit: 'mg/L' },
                { result_id: 5003, checkup_id: 1002, test_name: 'Fasting Blood Glucose', result_value: '92', unit: 'mg/dL' },
                { result_id: 5004, checkup_id: 1003, test_name: 'HbA1c', result_value: '6.3', unit: '%' },
                { result_id: 5005, checkup_id: 1003, test_name: 'TSH (Thyroid Stimulating Hormone)', result_value: '5.4', unit: 'mIU/L' },
                { result_id: 5006, checkup_id: 1004, test_name: 'Total Cholesterol', result_value: '238', unit: 'mg/dL' },
                { result_id: 5007, checkup_id: 1004, test_name: 'LDL Cholesterol', result_value: '156', unit: 'mg/dL' },
                { result_id: 5008, checkup_id: 1004, test_name: 'Serum Creatinine', result_value: '1.05', unit: 'mg/dL' },
                { result_id: 5009, checkup_id: 1005, test_name: 'Hemoglobin', result_value: '10.6', unit: 'g/dL' },
                { result_id: 5010, checkup_id: 1005, test_name: 'Serum Ferritin', result_value: '14', unit: 'ng/mL' },
                { result_id: 5011, checkup_id: 1006, test_name: 'Peak Expiratory Flow Rate', result_value: '410', unit: 'L/min' },
                { result_id: 5012, checkup_id: 1006, test_name: 'SpO2 (Resting)', result_value: '98', unit: '%' },
                { result_id: 5013, checkup_id: 1007, test_name: 'Fasting Blood Glucose', result_value: '86', unit: 'mg/dL' },
                { result_id: 5014, checkup_id: 1007, test_name: 'Hemoglobin', result_value: '13.4', unit: 'g/dL' }
            ]
        };
    }

    function loadDB() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) {
                const seed = createSeedData();
                localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
                return seed;
            }
            return JSON.parse(raw);
        } catch (e) {
            return createSeedData();
        }
    }

    function saveDB(db) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
        } catch (e) {
            // ignore storage errors
        }
    }

    function loadUser() {
        try {
            const raw = localStorage.getItem(SESSION_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    }

    function saveUser(user) {
        if (!user) {
            localStorage.removeItem(SESSION_KEY);
        } else {
            localStorage.setItem(SESSION_KEY, JSON.stringify(user));
        }
    }

    const state = {
        db: loadDB(),
        user: loadUser(),
        page: 'dashboard',
        flash: null,
        editPatientId: null,
        editCheckupId: null,
        patientFilter: '',
        testFilterCheckupId: 0,
        preselectCheckupId: 0,
        preselectPatientId: '',
        historyQuery: '',
        historyPatientId: '',
        historyOrder: 'asc',
        registeredBanner: null
    };

    function esc(val) {
        return String(val ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function hasPermission(perm) {
        if (!state.user) return false;
        const perms = ROLE_PERMISSIONS[state.user.role] || [];
        return perms.includes(perm);
    }

    function roleBadgeClass(role) {
        switch (role) {
            case 'Admin': return 'badge-admin';
            case 'Doctor': return 'badge-doctor';
            case 'Receptionist': return 'badge-receptionist';
            case 'Lab Technician': return 'badge-lab';
            case 'Patient': return 'badge-patient';
            default: return 'badge-neutral';
        }
    }

    function computeAge(dobStr) {
        if (!dobStr) return null;
        const parts = dobStr.split('-').map(Number);
        if (parts.length !== 3 || parts.some(isNaN)) return null;
        const birth = new Date(parts[0], parts[1] - 1, parts[2]);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (birth > today) return -1;
        let age = today.getFullYear() - birth.getFullYear();
        const mDiff = today.getMonth() - birth.getMonth();
        if (mDiff < 0 || (mDiff === 0 && today.getDate() < birth.getDate())) {
            age--;
        }
        return age;
    }

    function formatDate(dateStr) {
        if (!dateStr) return '—';
        const parts = dateStr.split('-').map(Number);
        if (parts.length !== 3 || parts.some(isNaN)) return esc(dateStr);
        const dt = new Date(parts[0], parts[1] - 1, parts[2]);
        return dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    }

    function setFlash(type, message) {
        state.flash = { type, message };
    }

    function navigate(page, opts) {
        state.page = page;
        if (opts) {
            if (opts.editPatientId !== undefined) state.editPatientId = opts.editPatientId;
            if (opts.editCheckupId !== undefined) state.editCheckupId = opts.editCheckupId;
            if (opts.historyPatientId !== undefined) state.historyPatientId = opts.historyPatientId;
            if (opts.preselectCheckupId !== undefined) state.preselectCheckupId = opts.preselectCheckupId;
            if (opts.preselectPatientId !== undefined) state.preselectPatientId = opts.preselectPatientId;
        }
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function findPatient(id) {
        return state.db.patients.find((p) => p.patient_id === id) || null;
    }

    function findDoctor(id) {
        return state.db.doctors.find((d) => d.doctor_id === id) || null;
    }

    function suggestNextPatientId() {
        let maxNum = 1000;
        state.db.patients.forEach((p) => {
            const m = p.patient_id.match(/^PAT-(\d+)$/);
            if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
        });
        return `PAT-${maxNum + 1}`;
    }

    function suggestNextDoctorId() {
        let maxNum = 100;
        state.db.doctors.forEach((d) => {
            const m = d.doctor_id.match(/^DOC-(\d+)$/);
            if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
        });
        return `DOC-${maxNum + 1}`;
    }

    function showFieldError(input, message) {
        if (!input) return;
        input.classList.add('is-invalid');
        const group = input.closest('.form-group') || input.parentElement;
        if (!group) return;
        let err = group.querySelector('.field-error');
        if (!err) {
            err = document.createElement('div');
            err.className = 'field-error';
            group.appendChild(err);
        }
        err.textContent = message;
        err.classList.add('visible');
    }

    function clearFieldError(input) {
        if (!input) return;
        input.classList.remove('is-invalid');
        const group = input.closest('.form-group') || input.parentElement;
        if (!group) return;
        const err = group.querySelector('.field-error');
        if (err) {
            err.textContent = '';
            err.classList.remove('visible');
        }
    }

    function attachLiveClear(form) {
        form.querySelectorAll('input, select, textarea').forEach((el) => {
            el.addEventListener('input', () => clearFieldError(el));
            el.addEventListener('change', () => clearFieldError(el));
        });
    }

    // =========================================================================
    // Login View
    // =========================================================================
    function renderLogin() {
        document.body.className = 'auth-page';
        const flashHtml = state.flash
            ? `<div class="alert alert-${esc(state.flash.type)}" role="alert"><span>${esc(state.flash.message)}</span></div>`
            : '';

        return `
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
                        Role-based clinical records with dynamic age calculation, vitals &amp; lab tracking, client-side validation, and printable visit histories.
                    </p>
                    <div style="font-size:.78rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;opacity:.8;">
                        Quick Demo Role Switcher (1-Click Sign In)
                    </div>
                    <div class="demo-grid">
                        ${DEMO_ACCOUNTS.map((acc) => `
                            <button type="button" class="demo-role-btn" data-demo-user="${esc(acc.username)}">
                                <div>
                                    <strong>${esc(acc.role)}</strong>
                                    <small>${esc(acc.desc)}</small>
                                </div>
                                <span class="mono" style="font-size:.76rem;background:rgba(255,255,255,.16);padding:.2rem .5rem;border-radius:6px;">
                                    ${esc(acc.username)}
                                </span>
                            </button>
                        `).join('')}
                    </div>
                </div>
                <div style="margin-top:1.35rem;padding-top:.9rem;border-top:1px solid rgba(255,255,255,.16);font-size:.8rem;opacity:.85;display:flex;justify-content:space-between;flex-wrap:wrap;gap:.5rem;">
                    <span>SEPM AAT-2 Project &middot; Vercel Live Demo</span>
                    <span>USN: <strong>1MJ24CD044</strong></span>
                </div>
            </section>

            <section class="auth-card">
                <h1 style="margin:0 0 .25rem;font-size:1.5rem;">Sign In</h1>
                <p style="margin:0 0 1.25rem;color:var(--text-subtle);font-size:.9rem;">
                    Use your role credentials below or click any demo role card on the left.
                </p>
                ${flashHtml}
                <form id="loginForm" novalidate>
                    <div class="form-group">
                        <label class="form-label" for="role_hint">Role (Optional Verification)</label>
                        <select class="form-control" id="role_hint" name="role_hint">
                            <option value="">Auto-detect from account</option>
                            <option value="Admin">Admin</option>
                            <option value="Receptionist">Receptionist</option>
                            <option value="Doctor">Doctor</option>
                            <option value="Lab Technician">Lab Technician</option>
                            <option value="Patient">Patient</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="username">Username <span class="required-star">*</span></label>
                        <input type="text" class="form-control" id="username" name="username" value="admin" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="password">Password <span class="required-star">*</span></label>
                        <input type="password" class="form-control" id="password" name="password" value="password" required>
                        <span class="field-hint">Pre-filled with demo credentials (<code>admin</code> / <code>password</code>).</span>
                    </div>
                    <button type="submit" class="btn btn-primary btn-block" style="padding:.72rem 1rem;">
                        Sign In to Portal
                    </button>
                </form>

                <div style="margin-top:1.4rem;padding-top:1rem;border-top:1px solid var(--border);">
                    <div style="font-size:.78rem;font-weight:700;color:var(--text-subtle);text-transform:uppercase;letter-spacing:.05em;margin-bottom:.5rem;">
                        Demo Credentials Reference (Password: <code>password</code>)
                    </div>
                    <div class="table-responsive">
                        <table class="table" style="font-size:.81rem;">
                            <thead><tr><th>Role</th><th>Username</th><th>Password</th></tr></thead>
                            <tbody>
                            ${DEMO_ACCOUNTS.map((acc) => `
                                <tr>
                                    <td><span class="badge ${roleBadgeClass(acc.role)}">${esc(acc.role)}</span></td>
                                    <td class="mono">${esc(acc.username)}</td>
                                    <td class="mono">${esc(acc.password)}</td>
                                </tr>
                            `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </section>
        </div>`;
    }

    // =========================================================================
    // Page Renderers
    // =========================================================================
    function renderDashboard() {
        const db = state.db;
        const role = state.user.role;
        const today = todayISO();

        if (role === 'Patient') {
            const patient = findPatient(state.user.linked_patient_id);
            const age = patient ? computeAge(patient.date_of_birth) : 0;
            const myVisits = db.checkups
                .filter((c) => c.patient_id === state.user.linked_patient_id)
                .sort((a, b) => (b.checkup_date + b.checkup_id).localeCompare(a.checkup_date + a.checkup_id));
            const myTestCount = db.test_results.filter((tr) =>
                myVisits.some((v) => v.checkup_id === tr.checkup_id)
            ).length;
            const upcoming = myVisits.filter((v) => v.next_visit_date && v.next_visit_date >= today);
            const latest = myVisits[0] || null;

            return `
                ${patient ? `
                <div class="patient-summary-banner">
                    <div>
                        <h2>Welcome, ${esc(patient.name)}</h2>
                        <div class="patient-meta-pills">
                            <span class="meta-pill mono">ID: ${esc(patient.patient_id)}</span>
                            <span class="meta-pill">Age: ${esc(age)} yrs</span>
                            <span class="meta-pill">${esc(patient.gender)}</span>
                            <span class="meta-pill">Phone: ${esc(patient.phone)}</span>
                        </div>
                    </div>
                    <button type="button" class="btn btn-outline" data-nav="history" style="background:#fff;color:var(--primary-dark);border:none;">
                        View Full Checkup History &amp; Print Report
                    </button>
                </div>` : ''}
                <div class="stats-grid">
                    <div class="stat-card"><div><div class="stat-label">My Checkups</div><div class="stat-value">${myVisits.length}</div><div class="stat-note">Total recorded visits</div></div></div>
                    <div class="stat-card accent-blue"><div><div class="stat-label">Latest Blood Pressure</div><div class="stat-value">${latest ? esc(latest.blood_pressure) : '—'}</div><div class="stat-note">${latest ? 'Recorded ' + formatDate(latest.checkup_date) : 'No visits yet'}</div></div></div>
                    <div class="stat-card accent-amber"><div><div class="stat-label">Upcoming Follow-Ups</div><div class="stat-value">${upcoming.length}</div><div class="stat-note">${upcoming.length ? 'Next: ' + formatDate(upcoming[0].next_visit_date) : 'None scheduled'}</div></div></div>
                    <div class="stat-card accent-emerald"><div><div class="stat-label">Lab Test Results</div><div class="stat-value">${myTestCount}</div><div class="stat-note">Diagnostic tests on file</div></div></div>
                </div>
                <div class="card">
                    <div class="card-header">
                        <div><h2 class="card-title">My Recent Checkups</h2><p class="card-subtitle">Read-only view of your personal clinical visits</p></div>
                        <button type="button" class="btn btn-primary btn-sm" data-nav="history">Open Complete Timeline</button>
                    </div>
                    <div class="card-body">
                        <div class="table-responsive">
                            <table class="table">
                                <thead><tr><th>Checkup ID</th><th>Date</th><th>Doctor</th><th>BP (mmHg)</th><th>Weight</th><th>Diagnosis</th><th>Next Visit</th></tr></thead>
                                <tbody>
                                ${myVisits.map((v) => {
                                    const doc = findDoctor(v.doctor_id);
                                    return `<tr>
                                        <td class="mono">#${v.checkup_id}</td>
                                        <td>${formatDate(v.checkup_date)}</td>
                                        <td>${esc(doc ? doc.name : v.doctor_id)}<br><small style="color:var(--text-subtle);">${esc(doc ? doc.specialization : '')}</small></td>
                                        <td class="mono">${esc(v.blood_pressure)}</td>
                                        <td>${esc(v.weight_kg)} kg</td>
                                        <td>${esc(v.diagnosis)}</td>
                                        <td>${formatDate(v.next_visit_date)}</td>
                                    </tr>`;
                                }).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>`;
        }

        const upcomingFollowups = db.checkups
            .filter((c) => c.next_visit_date && c.next_visit_date >= today)
            .sort((a, b) => a.next_visit_date.localeCompare(b.next_visit_date))
            .slice(0, 8);
        const recentCheckups = [...db.checkups]
            .sort((a, b) => b.checkup_date.localeCompare(a.checkup_date) || b.checkup_id - a.checkup_id)
            .slice(0, 6);

        return `
            <div class="stats-grid">
                <div class="stat-card"><div><div class="stat-label">Registered Patients</div><div class="stat-value">${db.patients.length}</div><div class="stat-note">Active patient records</div></div></div>
                <div class="stat-card accent-blue"><div><div class="stat-label">Checkups Recorded</div><div class="stat-value">${db.checkups.length}</div><div class="stat-note">Vitals &amp; clinical notes</div></div></div>
                <div class="stat-card accent-amber"><div><div class="stat-label">Upcoming Follow-Ups</div><div class="stat-value">${upcomingFollowups.length}</div><div class="stat-note">Scheduled from today onward</div></div></div>
                <div class="stat-card accent-emerald"><div><div class="stat-label">Lab Test Results</div><div class="stat-value">${db.test_results.length}</div><div class="stat-note">Diagnostic entries linked</div></div></div>
            </div>

            <div class="card">
                <div class="card-header">
                    <div><h2 class="card-title">Quick Actions</h2><p class="card-subtitle">Actions available for your role (${esc(role)})</p></div>
                </div>
                <div class="card-body">
                    <div class="actions-row">
                        ${hasPermission('patients_manage') ? `<button type="button" class="btn btn-primary" data-nav="patients">+ Register New Patient</button>` : (hasPermission('patients_view') ? `<button type="button" class="btn btn-outline" data-nav="patients">View Patient Directory</button>` : '')}
                        ${hasPermission('checkups_manage') ? `<button type="button" class="btn btn-secondary" data-nav="checkups">+ Log Checkup &amp; Vitals</button>` : (hasPermission('checkups_view') ? `<button type="button" class="btn btn-outline" data-nav="checkups">View Checkup Records</button>` : '')}
                        ${hasPermission('tests_manage') ? `<button type="button" class="btn btn-primary" data-nav="test_results">+ Enter Lab Test Results</button>` : (hasPermission('tests_view') ? `<button type="button" class="btn btn-outline" data-nav="test_results">View Lab Results</button>` : '')}
                        ${hasPermission('history_view_all') ? `<button type="button" class="btn btn-outline" data-nav="history">Search Patient History &amp; Print</button>` : ''}
                        ${hasPermission('doctors_manage') ? `<button type="button" class="btn btn-outline" data-nav="doctors">Manage Doctors</button>` : ''}
                    </div>
                </div>
            </div>

            <div class="grid-2">
                <section class="card">
                    <div class="card-header">
                        <div><h2 class="card-title">Upcoming Follow-Ups</h2><p class="card-subtitle">Patients with scheduled next visit dates</p></div>
                        <button type="button" class="btn btn-outline btn-sm" data-nav="history">Search History</button>
                    </div>
                    <div class="card-body" style="padding:0;">
                        ${upcomingFollowups.length === 0 ? '<div class="empty-state">No upcoming follow-ups scheduled.</div>' : `
                        <div class="table-responsive"><table class="table">
                            <thead><tr><th>Next Visit</th><th>Patient</th><th>Doctor</th><th>Action</th></tr></thead>
                            <tbody>
                            ${upcomingFollowups.map((c) => {
                                const pt = findPatient(c.patient_id);
                                const doc = findDoctor(c.doctor_id);
                                const age = pt ? computeAge(pt.date_of_birth) : '—';
                                return `<tr>
                                    <td><span class="badge badge-upcoming">${formatDate(c.next_visit_date)}</span></td>
                                    <td><strong>${esc(pt ? pt.name : c.patient_id)}</strong><div class="mono" style="font-size:.76rem;color:var(--text-subtle);">${esc(c.patient_id)} &middot; ${esc(age)} yrs</div></td>
                                    <td>${esc(doc ? doc.name : c.doctor_id)}</td>
                                    <td><button type="button" class="btn btn-outline btn-sm" data-open-history="${esc(c.patient_id)}">History</button></td>
                                </tr>`;
                            }).join('')}
                            </tbody>
                        </table></div>`}
                    </div>
                </section>

                <section class="card">
                    <div class="card-header">
                        <div><h2 class="card-title">Recent Checkups</h2><p class="card-subtitle">Latest clinical checkups recorded</p></div>
                        <button type="button" class="btn btn-outline btn-sm" data-nav="checkups">View All</button>
                    </div>
                    <div class="card-body" style="padding:0;">
                        <div class="table-responsive"><table class="table">
                            <thead><tr><th>Date</th><th>Patient</th><th>Vitals</th><th>Doctor</th></tr></thead>
                            <tbody>
                            ${recentCheckups.map((c) => {
                                const pt = findPatient(c.patient_id);
                                const doc = findDoctor(c.doctor_id);
                                return `<tr>
                                    <td><strong>${formatDate(c.checkup_date)}</strong><div class="mono" style="font-size:.76rem;color:var(--text-subtle);">#${c.checkup_id}</div></td>
                                    <td><a href="#" data-open-history="${esc(c.patient_id)}"><strong>${esc(pt ? pt.name : c.patient_id)}</strong></a><div class="mono" style="font-size:.76rem;color:var(--text-subtle);">${esc(c.patient_id)}</div></td>
                                    <td><span class="mono">${esc(c.blood_pressure)}</span> mmHg<br><small style="color:var(--text-subtle);">${esc(c.weight_kg)} kg</small></td>
                                    <td>${esc(doc ? doc.name : c.doctor_id)}</td>
                                </tr>`;
                            }).join('')}
                            </tbody>
                        </table></div>
                    </div>
                </section>
            </div>`;
    }

    function renderPatients() {
        const canManage = hasPermission('patients_manage');
        const editPt = canManage && state.editPatientId ? findPatient(state.editPatientId) : null;
        const q = state.patientFilter.trim().toLowerCase();
        const list = state.db.patients
            .filter((p) => !q || p.patient_id.toLowerCase().includes(q) || p.name.toLowerCase().includes(q) || p.phone.includes(q))
            .sort((a, b) => b.patient_id.localeCompare(a.patient_id));

        const formVals = editPt || {
            patient_id: suggestNextPatientId(),
            name: '',
            date_of_birth: '',
            gender: '',
            phone: ''
        };

        const regBanner = state.registeredBanner;
        state.registeredBanner = null;
        const regBannerHtml = regBanner ? `
        <div class="alert alert-success" role="status" style="flex-wrap:wrap;grid-column:1 / -1;">
            <div>
                <strong>Patient Registered:</strong> ${esc(regBanner.name)}
                (<span class="mono">${esc(regBanner.patient_id)}</span>, Age ${esc(regBanner.age)} yrs) has been saved.
            </div>
            <div class="actions-row" style="gap:.45rem;">
                <button type="button" class="btn btn-outline btn-sm" style="background:#fff;" data-open-history="${esc(regBanner.patient_id)}">View Patient Profile</button>
                ${hasPermission('checkups_manage') ? `<button type="button" class="btn btn-primary btn-sm" data-log-checkup-for="${esc(regBanner.patient_id)}">Book Checkup Now</button>` : ''}
            </div>
        </div>` : '';

        return `
        ${regBannerHtml}
        <div class="${canManage ? 'grid-sidebar-form' : ''}">
            ${canManage ? `
            <section class="card">
                <div class="card-header">
                    <div>
                        <h2 class="card-title">${editPt ? 'Edit Patient Record' : 'Register New Patient'}</h2>
                        <p class="card-subtitle">Unique ID + dynamic age computed from DOB</p>
                    </div>
                    ${editPt ? `<button type="button" class="btn btn-outline btn-sm" id="cancelEditPatient">Cancel Edit</button>` : ''}
                </div>
                <div class="card-body">
                    <form id="patientForm" novalidate>
                        <input type="hidden" name="mode" value="${editPt ? 'update' : 'create'}">
                        <div class="form-group">
                            <label class="form-label" for="patient_id">Patient ID <span class="required-star">*</span></label>
                            <input type="text" class="form-control mono" id="patient_id" name="patient_id" value="${esc(formVals.patient_id)}" ${editPt ? 'readonly' : 'required'}>
                            <span class="field-hint">Unique identifier (auto-suggested, editable).</span>
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="name">Full Name <span class="required-star">*</span></label>
                            <input type="text" class="form-control" id="name" name="name" value="${esc(formVals.name)}" placeholder="e.g., Kavita Krishnan" required>
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="date_of_birth">Date of Birth <span class="required-star">*</span></label>
                            <input type="date" class="form-control" id="date_of_birth" name="date_of_birth" value="${esc(formVals.date_of_birth)}" max="${todayISO()}" required>
                        </div>
                        <div class="form-group">
                            <div class="age-preview-box" id="age_preview">Select a Date of Birth to preview age</div>
                            <span class="field-hint">Age is derived dynamically from DOB (not stored redundantly).</span>
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="gender">Gender <span class="required-star">*</span></label>
                            <select class="form-control" id="gender" name="gender" required>
                                <option value="">-- Select Gender --</option>
                                ${['Male', 'Female', 'Other'].map((g) => `<option value="${g}" ${formVals.gender === g ? 'selected' : ''}>${g}</option>`).join('')}
                            </select>
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="phone">Phone Number <span class="required-star">*</span></label>
                            <input type="tel" class="form-control" id="phone" name="phone" value="${esc(formVals.phone)}" placeholder="e.g., 9845011223" required>
                            <span class="field-hint">10–15 digits (spaces or hyphens allowed).</span>
                        </div>
                        <button type="submit" class="btn btn-primary btn-block">${editPt ? 'Save Patient Changes' : 'Register Patient'}</button>
                    </form>
                </div>
            </section>` : ''}

            <section class="card">
                <div class="card-header">
                    <div>
                        <h2 class="card-title">Registered Patients (${list.length})</h2>
                        <p class="card-subtitle">Age computed live from date_of_birth</p>
                    </div>
                    <form id="patientFilterForm" class="actions-row" style="gap:.4rem;">
                        <input type="text" class="form-control" id="patientFilterInput" value="${esc(state.patientFilter)}" placeholder="Filter ID, name, phone..." style="width:200px;padding:.4rem .65rem;">
                        <button type="submit" class="btn btn-outline btn-sm">Filter</button>
                        ${state.patientFilter ? `<button type="button" class="btn btn-outline btn-sm" id="resetPatientFilter">Reset</button>` : ''}
                    </form>
                </div>
                <div class="card-body" style="padding:0;">
                    ${list.length === 0 ? '<div class="empty-state">No matching patients found.</div>' : `
                    <div class="table-responsive"><table class="table">
                        <thead><tr><th>Patient ID</th><th>Name</th><th>DOB &amp; Age</th><th>Gender</th><th>Phone</th><th>Visits</th><th>Actions</th></tr></thead>
                        <tbody>
                        ${list.map((p) => {
                            const age = computeAge(p.date_of_birth);
                            const visits = state.db.checkups.filter((c) => c.patient_id === p.patient_id).length;
                            return `<tr data-patient-row="1" data-search="${esc((p.patient_id + ' ' + p.name + ' ' + p.phone).toLowerCase())}">
                                <td class="mono"><strong>${esc(p.patient_id)}</strong></td>
                                <td><strong>${esc(p.name)}</strong></td>
                                <td><span>${formatDate(p.date_of_birth)}</span><br><span class="badge badge-neutral">${esc(age)} yrs</span></td>
                                <td>${esc(p.gender)}</td>
                                <td class="mono">${esc(p.phone)}</td>
                                <td>${visits}</td>
                                <td>
                                    <div class="actions-row" style="gap:.35rem;">
                                        <button type="button" class="btn btn-outline btn-sm" data-open-history="${esc(p.patient_id)}">Profile</button>
                                        ${hasPermission('checkups_manage') ? `<button type="button" class="btn btn-primary btn-sm" data-log-checkup-for="${esc(p.patient_id)}">Checkup</button>` : ''}
                                        ${canManage ? `<button type="button" class="btn btn-outline btn-sm" data-edit-patient="${esc(p.patient_id)}">Edit</button>` : ''}
                                        ${canManage && visits === 0 ? `<button type="button" class="btn btn-danger btn-sm" data-delete-patient="${esc(p.patient_id)}">Delete</button>` : ''}
                                    </div>
                                </td>
                            </tr>`;
                        }).join('')}
                        </tbody>
                    </table></div>`}
                </div>
            </section>
        </div>`;
    }

    function renderCheckups() {
        const canManage = hasPermission('checkups_manage');
        const canAddTests = hasPermission('tests_manage');
        const editChk = canManage && state.editCheckupId
            ? state.db.checkups.find((c) => c.checkup_id === state.editCheckupId)
            : null;
        const formVals = editChk || {
            checkup_id: 0,
            patient_id: state.preselectPatientId || '',
            doctor_id: state.user.linked_doctor_id || '',
            checkup_date: todayISO(),
            blood_pressure: '',
            weight_kg: '',
            diagnosis: '',
            next_visit_date: ''
        };
        const sortedCheckups = [...state.db.checkups].sort((a, b) =>
            b.checkup_date.localeCompare(a.checkup_date) || b.checkup_id - a.checkup_id
        );

        const regBanner = state.registeredBanner;
        state.registeredBanner = null;
        const regBannerHtml = regBanner ? `
        <div class="alert alert-success" role="status" style="flex-wrap:wrap;grid-column:1 / -1;">
            <div>
                <strong>Patient Registered:</strong> ${esc(regBanner.name)}
                (<span class="mono">${esc(regBanner.patient_id)}</span>, Age ${esc(regBanner.age)} yrs) has been saved.
            </div>
            <div class="actions-row" style="gap:.45rem;">
                <button type="button" class="btn btn-outline btn-sm" style="background:#fff;" data-open-history="${esc(regBanner.patient_id)}">View Patient Profile</button>
                ${hasPermission('checkups_manage') ? `<button type="button" class="btn btn-primary btn-sm" data-log-checkup-for="${esc(regBanner.patient_id)}">Book Checkup Now</button>` : ''}
            </div>
        </div>` : '';

        return `
        ${regBannerHtml}
        <div class="${canManage ? 'grid-sidebar-form' : ''}">
            ${canManage ? `
            <section class="card">
                <div class="card-header">
                    <div>
                        <h2 class="card-title">${editChk ? `Edit Checkup #${editChk.checkup_id}` : 'Log Checkup & Vitals'}</h2>
                        <p class="card-subtitle">Link patient, doctor, vitals &amp; clinical diagnosis</p>
                    </div>
                    ${editChk ? `<button type="button" class="btn btn-outline btn-sm" id="cancelEditCheckup">Cancel</button>` : ''}
                </div>
                <div class="card-body">
                    <form id="checkupForm" novalidate>
                        <input type="hidden" name="checkup_id" value="${editChk ? editChk.checkup_id : 0}">
                        <div class="form-group">
                            <label class="form-label" for="chk_patient_id">Patient <span class="required-star">*</span></label>
                            <select class="form-control" id="chk_patient_id" name="patient_id" required>
                                <option value="">-- Select Patient --</option>
                                ${[...state.db.patients].sort((a, b) => a.name.localeCompare(b.name)).map((pt) => `
                                    <option value="${esc(pt.patient_id)}" ${formVals.patient_id === pt.patient_id ? 'selected' : ''}>
                                        ${esc(pt.name)} (${esc(pt.patient_id)} &middot; ${computeAge(pt.date_of_birth)} yrs)
                                    </option>
                                `).join('')}
                            </select>
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="chk_doctor_id">Attending Doctor <span class="required-star">*</span></label>
                            <select class="form-control" id="chk_doctor_id" name="doctor_id" required>
                                <option value="">-- Select Doctor --</option>
                                ${state.db.doctors.map((d) => `
                                    <option value="${esc(d.doctor_id)}" ${formVals.doctor_id === d.doctor_id ? 'selected' : ''}>
                                        ${esc(d.name)} (${esc(d.specialization)})
                                    </option>
                                `).join('')}
                            </select>
                        </div>
                        <div class="form-grid">
                            <div class="form-group">
                                <label class="form-label" for="checkup_date">Checkup Date <span class="required-star">*</span></label>
                                <input type="date" class="form-control" id="checkup_date" name="checkup_date" value="${esc(formVals.checkup_date)}" max="${todayISO()}" required>
                            </div>
                            <div class="form-group">
                                <label class="form-label" for="next_visit_date">Next Visit Date</label>
                                <input type="date" class="form-control" id="next_visit_date" name="next_visit_date" value="${esc(formVals.next_visit_date || '')}">
                                <span class="field-hint">Optional follow-up date.</span>
                            </div>
                        </div>
                        <div class="form-grid">
                            <div class="form-group">
                                <label class="form-label" for="blood_pressure">Blood Pressure (mmHg) <span class="required-star">*</span></label>
                                <input type="text" class="form-control mono" id="blood_pressure" name="blood_pressure" value="${esc(formVals.blood_pressure)}" placeholder="e.g., 120/80" required>
                            </div>
                            <div class="form-group">
                                <label class="form-label" for="weight_kg">Weight (kg) <span class="required-star">*</span></label>
                                <input type="number" step="0.1" min="0.5" max="350" class="form-control" id="weight_kg" name="weight_kg" value="${esc(formVals.weight_kg)}" placeholder="e.g., 68.5" required>
                            </div>
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="diagnosis">Diagnosis &amp; Clinical Notes <span class="required-star">*</span></label>
                            <textarea class="form-control" id="diagnosis" name="diagnosis" placeholder="Enter clinical findings, diagnosis, and advice..." required>${esc(formVals.diagnosis)}</textarea>
                        </div>
                        <button type="submit" class="btn btn-primary btn-block">${editChk ? 'Update Checkup Record' : 'Save Checkup & Vitals'}</button>
                    </form>
                </div>
            </section>` : ''}

            <section class="card">
                <div class="card-header">
                    <div><h2 class="card-title">Recorded Checkups (${sortedCheckups.length})</h2><p class="card-subtitle">Clinical encounters with linked lab counts</p></div>
                </div>
                <div class="card-body" style="padding:0;">
                    <div class="table-responsive"><table class="table">
                        <thead><tr><th>Checkup</th><th>Patient</th><th>Doctor</th><th>Vitals</th><th>Diagnosis</th><th>Follow-Up</th><th>Actions</th></tr></thead>
                        <tbody>
                        ${sortedCheckups.map((c) => {
                            const pt = findPatient(c.patient_id);
                            const doc = findDoctor(c.doctor_id);
                            const testCount = state.db.test_results.filter((tr) => tr.checkup_id === c.checkup_id).length;
                            return `<tr>
                                <td><span class="mono"><strong>#${c.checkup_id}</strong></span><br><small style="color:var(--text-subtle);">${formatDate(c.checkup_date)}</small></td>
                                <td><strong>${esc(pt ? pt.name : c.patient_id)}</strong><div class="mono" style="font-size:.76rem;color:var(--text-subtle);">${esc(c.patient_id)} &middot; ${pt ? computeAge(pt.date_of_birth) : '—'} yrs</div></td>
                                <td>${esc(doc ? doc.name : c.doctor_id)}<div style="font-size:.77rem;color:var(--text-subtle);">${esc(doc ? doc.specialization : '')}</div></td>
                                <td><span class="mono">${esc(c.blood_pressure)}</span> mmHg<br><small>${esc(c.weight_kg)} kg</small></td>
                                <td style="max-width:260px;">${esc(c.diagnosis)}</td>
                                <td>${c.next_visit_date ? `<span class="badge ${c.next_visit_date >= todayISO() ? 'badge-upcoming' : 'badge-neutral'}">${formatDate(c.next_visit_date)}</span>` : '<span style="color:var(--text-subtle);">—</span>'}</td>
                                <td>
                                    <div class="actions-row" style="gap:.35rem;">
                                        <button type="button" class="btn btn-outline btn-sm" data-open-history="${esc(c.patient_id)}">History</button>
                                        ${canManage ? `<button type="button" class="btn btn-outline btn-sm" data-edit-checkup="${c.checkup_id}">Edit</button>` : ''}
                                        ${canAddTests ? `<button type="button" class="btn btn-secondary btn-sm" data-add-test-for="${c.checkup_id}">+ Lab (${testCount})</button>` : ''}
                                    </div>
                                </td>
                            </tr>`;
                        }).join('')}
                        </tbody>
                    </table></div>
                </div>
            </section>
        </div>`;
    }

    function renderTestResults() {
        const canManage = hasPermission('tests_manage');
        const checkupsSorted = [...state.db.checkups].sort((a, b) =>
            b.checkup_date.localeCompare(a.checkup_date) || b.checkup_id - a.checkup_id
        );
        const list = [...state.db.test_results]
            .filter((r) => !state.testFilterCheckupId || r.checkup_id === state.testFilterCheckupId)
            .sort((a, b) => b.result_id - a.result_id);

        return `
        ${canManage ? `
        <section class="card">
            <div class="card-header">
                <div><h2 class="card-title">Add Lab / Test Results</h2><p class="card-subtitle">Link one or more test measurements to a Checkup ID</p></div>
                <button type="button" class="btn btn-outline btn-sm" id="addTestRowBtn">+ Add Another Test Row</button>
            </div>
            <div class="card-body">
                <form id="testResultForm" novalidate>
                    <div class="form-group">
                        <label class="form-label" for="tr_checkup_id">Linked Checkup Record <span class="required-star">*</span></label>
                        <select class="form-control" id="tr_checkup_id" name="checkup_id" required>
                            <option value="">-- Select Checkup (ID &middot; Patient &middot; Date) --</option>
                            ${checkupsSorted.map((c) => {
                                const pt = findPatient(c.patient_id);
                                const doc = findDoctor(c.doctor_id);
                                const sel = state.preselectCheckupId === c.checkup_id ? 'selected' : '';
                                return `<option value="${c.checkup_id}" ${sel}>#${c.checkup_id} &mdash; ${esc(pt ? pt.name : c.patient_id)} (${esc(c.patient_id)}) &middot; ${formatDate(c.checkup_date)} &middot; ${esc(doc ? doc.name : c.doctor_id)}</option>`;
                            }).join('')}
                        </select>
                    </div>
                    <div id="testRowsContainer">
                        <div class="test-row">
                            <div class="form-group" style="margin-bottom:0;"><label class="form-label">Test Name <span class="required-star">*</span></label><input type="text" class="form-control" name="test_name[]" placeholder="e.g., Hemoglobin" required></div>
                            <div class="form-group" style="margin-bottom:0;"><label class="form-label">Result Value <span class="required-star">*</span></label><input type="text" class="form-control mono" name="result_value[]" placeholder="e.g., 13.8" required></div>
                            <div class="form-group" style="margin-bottom:0;"><label class="form-label">Unit <span class="required-star">*</span></label><input type="text" class="form-control" name="unit[]" placeholder="e.g., g/dL" required></div>
                            <div style="padding-top:1.75rem;"><button type="button" class="btn btn-danger btn-sm remove-test-row" disabled>Remove</button></div>
                        </div>
                    </div>
                    <div class="actions-row" style="justify-content:space-between;margin-top:.75rem;">
                        <div style="font-size:.82rem;color:var(--text-subtle);">Common tests: <em>Fasting Blood Glucose (mg/dL), HbA1c (%), Hemoglobin (g/dL), Total Cholesterol (mg/dL), TSH (mIU/L)</em></div>
                        <button type="submit" class="btn btn-primary">Save Lab Test Results</button>
                    </div>
                </form>
            </div>
        </section>` : ''}

        <section class="card">
            <div class="card-header">
                <div><h2 class="card-title">Recorded Lab Results (${list.length}) ${state.testFilterCheckupId ? `for Checkup #${state.testFilterCheckupId}` : ''}</h2><p class="card-subtitle">All diagnostic test entries linked to checkups</p></div>
                ${state.testFilterCheckupId ? `<button type="button" class="btn btn-outline btn-sm" id="clearTestFilter">Show All Checkups</button>` : ''}
            </div>
            <div class="card-body" style="padding:0;">
                ${list.length === 0 ? '<div class="empty-state">No lab test results recorded for this selection yet.</div>' : `
                <div class="table-responsive"><table class="table">
                    <thead><tr><th>Result ID</th><th>Checkup</th><th>Patient</th><th>Test Name</th><th>Result Value</th><th>Unit</th><th>Actions</th></tr></thead>
                    <tbody>
                    ${list.map((r) => {
                        const chk = state.db.checkups.find((c) => c.checkup_id === r.checkup_id);
                        const pt = chk ? findPatient(chk.patient_id) : null;
                        return `<tr>
                            <td class="mono">#${r.result_id}</td>
                            <td><span class="mono"><strong>#${r.checkup_id}</strong></span><br><small style="color:var(--text-subtle);">${chk ? formatDate(chk.checkup_date) : '—'}</small></td>
                            <td><strong>${esc(pt ? pt.name : '—')}</strong><div class="mono" style="font-size:.76rem;color:var(--text-subtle);">${esc(pt ? pt.patient_id : '')}</div></td>
                            <td><strong>${esc(r.test_name)}</strong></td>
                            <td class="mono"><strong>${esc(r.result_value)}</strong></td>
                            <td>${esc(r.unit)}</td>
                            <td>
                                <div class="actions-row" style="gap:.35rem;">
                                    ${pt ? `<button type="button" class="btn btn-outline btn-sm" data-open-history="${esc(pt.patient_id)}">Patient History</button>` : ''}
                                    ${canManage ? `<button type="button" class="btn btn-danger btn-sm" data-delete-result="${r.result_id}">Delete</button>` : ''}
                                </div>
                            </td>
                        </tr>`;
                    }).join('')}
                    </tbody>
                </table></div>`}
            </div>
        </section>`;
    }

    function renderHistory() {
        const isPatientRole = state.user.role === 'Patient';
        let selectedPatientId = isPatientRole ? state.user.linked_patient_id : state.historyPatientId;
        const q = state.historyQuery.trim().toLowerCase();

        let matches = [];
        if (!isPatientRole) {
            matches = state.db.patients
                .filter((p) => !q || p.patient_id.toLowerCase().includes(q) || p.name.toLowerCase().includes(q))
                .sort((a, b) => a.name.localeCompare(b.name));
            if (!selectedPatientId && q && matches.length === 1) {
                selectedPatientId = matches[0].patient_id;
            }
        }

        const selectedPatient = selectedPatientId ? findPatient(selectedPatientId) : null;
        let visits = [];
        if (selectedPatient) {
            visits = state.db.checkups
                .filter((c) => c.patient_id === selectedPatient.patient_id)
                .sort((a, b) => {
                    const cmp = a.checkup_date.localeCompare(b.checkup_date) || a.checkup_id - b.checkup_id;
                    return state.historyOrder === 'desc' ? -cmp : cmp;
                });
        }

        return `
        ${!isPatientRole ? `
        <section class="card no-print">
            <div class="card-header">
                <div><h2 class="card-title">Search Patient Records</h2><p class="card-subtitle">Enter a Patient Name (e.g., Aarav) or Patient ID (e.g., PAT-1001)</p></div>
            </div>
            <div class="card-body">
                <form id="historySearchForm" class="actions-row" style="gap:.75rem;">
                    <input type="text" class="form-control" id="historySearchInput" value="${esc(state.historyQuery)}" placeholder="Search by Patient Name or Patient ID..." style="flex:1;min-width:220px;">
                    <button type="submit" class="btn btn-primary">Search History</button>
                    ${(state.historyQuery || state.historyPatientId) ? `<button type="button" class="btn btn-outline" id="clearHistorySearch">Clear</button>` : ''}
                </form>
            </div>
        </section>` : ''}

        ${!isPatientRole && !selectedPatient ? (matches.length ? `
        <section class="card no-print">
            <div class="card-header"><h2 class="card-title">${q ? `Matching Patients (${matches.length})` : 'Select a Patient to Inspect History'}</h2></div>
            <div class="card-body" style="padding:0;">
                <div class="table-responsive"><table class="table">
                    <thead><tr><th>Patient ID</th><th>Name</th><th>Age / Gender</th><th>Phone</th><th>Visits</th><th>Action</th></tr></thead>
                    <tbody>
                    ${matches.map((mp) => {
                        const cnt = state.db.checkups.filter((c) => c.patient_id === mp.patient_id).length;
                        return `<tr>
                            <td class="mono"><strong>${esc(mp.patient_id)}</strong></td>
                            <td><strong>${esc(mp.name)}</strong></td>
                            <td>${computeAge(mp.date_of_birth)} yrs &middot; ${esc(mp.gender)}</td>
                            <td class="mono">${esc(mp.phone)}</td>
                            <td>${cnt}</td>
                            <td><button type="button" class="btn btn-primary btn-sm" data-open-history="${esc(mp.patient_id)}">View Timeline</button></td>
                        </tr>`;
                    }).join('')}
                    </tbody>
                </table></div>
            </div>
        </section>` : `<div class="alert alert-warning"><span>No patients found matching "${esc(state.historyQuery)}".</span></div>`) : ''}

        ${selectedPatient ? `
        <div class="print-only" style="margin-bottom:1rem;border-bottom:2px solid #0f766e;padding-bottom:.5rem;">
            <div style="display:flex;justify-content:space-between;align-items:baseline;">
                <strong style="font-size:1.2rem;color:#0f766e;">MediCare EHR — Clinical Checkup History Report</strong>
                <span style="font-size:.85rem;color:#475569;">Printed: ${new Date().toLocaleString()}</span>
            </div>
        </div>
        <div class="patient-summary-banner">
            <div>
                <h2>${esc(selectedPatient.name)}</h2>
                <div class="patient-meta-pills">
                    <span class="meta-pill mono">ID: ${esc(selectedPatient.patient_id)}</span>
                    <span class="meta-pill">DOB: ${formatDate(selectedPatient.date_of_birth)} (${computeAge(selectedPatient.date_of_birth)} yrs)</span>
                    <span class="meta-pill">${esc(selectedPatient.gender)}</span>
                    <span class="meta-pill">Phone: ${esc(selectedPatient.phone)}</span>
                    <span class="meta-pill">Total Visits: ${visits.length}</span>
                </div>
            </div>
            <div class="actions-row no-print">
                <button type="button" class="btn btn-outline" id="toggleHistoryOrder" style="background:rgba(255,255,255,.15);color:#fff;border-color:rgba(255,255,255,.35);">
                    ${state.historyOrder === 'asc' ? 'Sort: Latest First' : 'Sort: Chronological'}
                </button>
                ${hasPermission('checkups_manage') ? `<button type="button" class="btn btn-outline" data-log-checkup-for="${esc(selectedPatient.patient_id)}" style="background:rgba(255,255,255,.15);color:#fff;border-color:rgba(255,255,255,.35);">+ Log Checkup</button>` : ''}
                <button type="button" class="btn btn-outline" onclick="window.print()" style="background:#fff;color:var(--primary-dark);border:none;">Print Report</button>
            </div>
        </div>
        ${visits.length === 0 ? `<div class="card"><div class="card-body empty-state">No checkup visits have been recorded for ${esc(selectedPatient.name)} yet.</div></div>` : visits.map((visit, idx) => {
            const doc = findDoctor(visit.doctor_id);
            const visitNum = state.historyOrder === 'asc' ? idx + 1 : visits.length - idx;
            const tests = state.db.test_results.filter((tr) => tr.checkup_id === visit.checkup_id);
            return `
            <article class="visit-card">
                <div class="visit-header">
                    <div>
                        <span class="badge badge-doctor">Visit #${visitNum}</span>
                        <span class="mono" style="margin-left:.4rem;color:var(--text-subtle);">Checkup #${visit.checkup_id}</span>
                        <h3 style="margin:.35rem 0 .1rem;font-size:1.05rem;">${formatDate(visit.checkup_date)} &mdash; ${esc(doc ? doc.name : visit.doctor_id)}</h3>
                        <div style="font-size:.83rem;color:var(--text-subtle);">${esc(doc ? doc.specialization : '')} &middot; ${esc(doc ? doc.email : '')}</div>
                    </div>
                    <div style="text-align:right;">
                        ${visit.next_visit_date ? `<div style="font-size:.76rem;color:var(--text-subtle);margin-bottom:.2rem;">Follow-Up Scheduled</div><span class="badge ${visit.next_visit_date >= todayISO() ? 'badge-upcoming' : 'badge-done'}">${formatDate(visit.next_visit_date)}</span>` : '<span class="badge badge-neutral">No Follow-Up Scheduled</span>'}
                    </div>
                </div>
                <div class="vitals-strip">
                    <div class="vital-box"><div class="vital-label">Blood Pressure</div><div class="vital-value mono">${esc(visit.blood_pressure)} mmHg</div></div>
                    <div class="vital-box"><div class="vital-label">Weight</div><div class="vital-value">${esc(visit.weight_kg)} kg</div></div>
                    <div class="vital-box"><div class="vital-label">Lab Tests Attached</div><div class="vital-value">${tests.length}</div></div>
                </div>
                <div style="margin-bottom:1rem;">
                    <div style="font-size:.78rem;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--text-subtle);margin-bottom:.25rem;">Clinical Diagnosis &amp; Notes</div>
                    <div style="background:var(--surface-muted);border:1px solid var(--border);border-radius:var(--radius-sm);padding:.75rem .9rem;">${esc(visit.diagnosis)}</div>
                </div>
                <div>
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.45rem;">
                        <span style="font-size:.78rem;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--text-subtle);">Attached Lab / Test Results</span>
                        <div class="actions-row no-print" style="gap:.4rem;">
                            ${hasPermission('checkups_manage') ? `<button type="button" class="btn btn-outline btn-sm" data-edit-checkup="${visit.checkup_id}">Edit Vitals</button>` : ''}
                            ${hasPermission('tests_manage') ? `<button type="button" class="btn btn-secondary btn-sm" data-add-test-for="${visit.checkup_id}">+ Add Lab Result</button>` : ''}
                        </div>
                    </div>
                    ${tests.length === 0 ? '<div style="font-size:.86rem;color:var(--text-subtle);font-style:italic;">No lab test results attached to this checkup.</div>' : `
                    <div class="table-responsive"><table class="table">
                        <thead><tr><th>Result ID</th><th>Test Name</th><th>Result Value</th><th>Unit</th></tr></thead>
                        <tbody>
                        ${tests.map((tr) => `<tr><td class="mono">#${tr.result_id}</td><td><strong>${esc(tr.test_name)}</strong></td><td class="mono"><strong>${esc(tr.result_value)}</strong></td><td>${esc(tr.unit)}</td></tr>`).join('')}
                        </tbody>
                    </table></div>`}
                </div>
            </article>`;
        }).join('')}` : ''}
        `;
    }

    function renderDoctors() {
        const canManage = hasPermission('doctors_manage');
        const regBanner = state.registeredBanner;
        state.registeredBanner = null;
        const regBannerHtml = regBanner ? `
        <div class="alert alert-success" role="status" style="flex-wrap:wrap;grid-column:1 / -1;">
            <div>
                <strong>Patient Registered:</strong> ${esc(regBanner.name)}
                (<span class="mono">${esc(regBanner.patient_id)}</span>, Age ${esc(regBanner.age)} yrs) has been saved.
            </div>
            <div class="actions-row" style="gap:.45rem;">
                <button type="button" class="btn btn-outline btn-sm" style="background:#fff;" data-open-history="${esc(regBanner.patient_id)}">View Patient Profile</button>
                ${hasPermission('checkups_manage') ? `<button type="button" class="btn btn-primary btn-sm" data-log-checkup-for="${esc(regBanner.patient_id)}">Book Checkup Now</button>` : ''}
            </div>
        </div>` : '';

        return `
        ${regBannerHtml}
        <div class="${canManage ? 'grid-sidebar-form' : ''}">
            ${canManage ? `
            <section class="card">
                <div class="card-header"><div><h2 class="card-title">Add Doctor</h2><p class="card-subtitle">Admin-only physician registration</p></div></div>
                <div class="card-body">
                    <form id="doctorForm" novalidate>
                        <div class="form-group"><label class="form-label" for="doctor_id">Doctor ID <span class="required-star">*</span></label><input type="text" class="form-control mono" id="doctor_id" name="doctor_id" value="${esc(suggestNextDoctorId())}" required></div>
                        <div class="form-group"><label class="form-label" for="doc_name">Full Name <span class="required-star">*</span></label><input type="text" class="form-control" id="doc_name" name="name" placeholder="e.g., Dr. Siddharth Verma" required></div>
                        <div class="form-group"><label class="form-label" for="specialization">Specialization <span class="required-star">*</span></label><input type="text" class="form-control" id="specialization" name="specialization" placeholder="e.g., Orthopedics" required></div>
                        <div class="form-group"><label class="form-label" for="email">Email Address <span class="required-star">*</span></label><input type="email" class="form-control" id="email" name="email" placeholder="doctor@medicare-clinic.local" required></div>
                        <button type="submit" class="btn btn-primary btn-block">Add Doctor</button>
                    </form>
                </div>
            </section>` : ''}
            <section class="card">
                <div class="card-header"><div><h2 class="card-title">Registered Doctors (${state.db.doctors.length})</h2><p class="card-subtitle">Normalized physician directory</p></div></div>
                <div class="card-body" style="padding:0;">
                    <div class="table-responsive"><table class="table">
                        <thead><tr><th>Doctor ID</th><th>Name</th><th>Specialization</th><th>Email</th><th>Checkups</th>${canManage ? '<th>Actions</th>' : ''}</tr></thead>
                        <tbody>
                        ${state.db.doctors.map((d) => {
                            const cnt = state.db.checkups.filter((c) => c.doctor_id === d.doctor_id).length;
                            return `<tr>
                                <td class="mono"><strong>${esc(d.doctor_id)}</strong></td>
                                <td><strong>${esc(d.name)}</strong></td>
                                <td><span class="badge badge-doctor">${esc(d.specialization)}</span></td>
                                <td class="mono">${esc(d.email)}</td>
                                <td>${cnt}</td>
                                ${canManage ? `<td>${cnt === 0 ? `<button type="button" class="btn btn-danger btn-sm" data-delete-doctor="${esc(d.doctor_id)}">Delete</button>` : '<span style="font-size:.78rem;color:var(--text-subtle);">In use</span>'}</td>` : ''}
                            </tr>`;
                        }).join('')}
                        </tbody>
                    </table></div>
                </div>
            </section>
        </div>`;
    }

    function renderAppShell() {
        document.body.className = '';
        const role = state.user.role;
        const pageMeta = {
            dashboard: { title: 'Dashboard', sub: `Clinical overview and quick actions for ${role}` },
            patients: { title: hasPermission('patients_manage') ? 'Patients & Registration' : 'Patient Directory', sub: 'Manage patient profiles with live computed age from DOB' },
            checkups: { title: hasPermission('checkups_manage') ? 'Checkup & Vitals Entry' : 'Checkup Records', sub: 'Record patient checkups, vitals, clinical diagnosis, and follow-ups' },
            test_results: { title: hasPermission('tests_manage') ? 'Lab & Test Results Entry' : 'Lab Test Results', sub: 'Attach one or more diagnostic test results to a recorded checkup' },
            history: { title: role === 'Patient' ? 'My Checkup History' : 'Search & Visit History', sub: 'Chronological visits, vitals, diagnosis, lab results & printable report' },
            doctors: { title: hasPermission('doctors_manage') ? 'Doctors & Staff Management' : 'Doctors Directory', sub: 'Registered physicians and clinical specializations' }
        };
        const meta = pageMeta[state.page] || pageMeta.dashboard;

        let bodyHtml = '';
        if (state.page === 'dashboard') bodyHtml = renderDashboard();
        else if (state.page === 'patients' && hasPermission('patients_view')) bodyHtml = renderPatients();
        else if (state.page === 'checkups' && hasPermission('checkups_view')) bodyHtml = renderCheckups();
        else if (state.page === 'test_results' && hasPermission('tests_view')) bodyHtml = renderTestResults();
        else if (state.page === 'history' && (hasPermission('history_view_all') || hasPermission('history_view_own'))) bodyHtml = renderHistory();
        else if (state.page === 'doctors' && hasPermission('doctors_view')) bodyHtml = renderDoctors();
        else bodyHtml = renderDashboard();

        const flashHtml = state.flash
            ? `<div class="alert alert-${esc(state.flash.type)} no-print" role="alert"><span>${esc(state.flash.message)}</span><button type="button" class="alert-close" id="dismissFlash">&times;</button></div>`
            : '';

        return `
        <div class="app-shell">
            <aside class="sidebar" id="sidebar">
                <div class="sidebar-brand">
                    <div class="brand-logo"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg></div>
                    <div><div class="brand-title">MediCare EHR</div><div class="brand-subtitle">Checkup Record System</div></div>
                </div>
                <nav class="sidebar-nav">
                    <div class="nav-section-label">Overview</div>
                    <a href="#" class="nav-link ${state.page === 'dashboard' ? 'active' : ''}" data-nav="dashboard"><span>Dashboard</span></a>
                    ${hasPermission('patients_view') ? `<div class="nav-section-label">Clinical Records</div><a href="#" class="nav-link ${state.page === 'patients' ? 'active' : ''}" data-nav="patients"><span>${hasPermission('patients_manage') ? 'Patients & Registration' : 'Patient Directory'}</span></a>` : ''}
                    ${hasPermission('checkups_view') ? `<a href="#" class="nav-link ${state.page === 'checkups' ? 'active' : ''}" data-nav="checkups"><span>${hasPermission('checkups_manage') ? 'Checkup & Vitals Entry' : 'Checkup Records'}</span></a>` : ''}
                    ${hasPermission('tests_view') ? `<a href="#" class="nav-link ${state.page === 'test_results' ? 'active' : ''}" data-nav="test_results"><span>${hasPermission('tests_manage') ? 'Lab & Test Results' : 'Lab Results View'}</span></a>` : ''}
                    ${(hasPermission('history_view_all') || hasPermission('history_view_own')) ? `<a href="#" class="nav-link ${state.page === 'history' ? 'active' : ''}" data-nav="history"><span>${role === 'Patient' ? 'My Checkup History' : 'Search & Visit History'}</span></a>` : ''}
                    ${hasPermission('doctors_view') ? `<div class="nav-section-label">Administration</div><a href="#" class="nav-link ${state.page === 'doctors' ? 'active' : ''}" data-nav="doctors"><span>${hasPermission('doctors_manage') ? 'Doctors & Staff' : 'Doctors Directory'}</span></a>` : ''}
                </nav>
                <div class="sidebar-footer">
                    <div class="user-card">
                        <div class="user-avatar">${esc(state.user.full_name.charAt(0).toUpperCase())}</div>
                        <div class="user-meta">
                            <div class="user-name">${esc(state.user.full_name)}</div>
                            <span class="badge ${roleBadgeClass(role)}">${esc(role)}</span>
                        </div>
                    </div>
                    <button type="button" class="btn btn-outline btn-sm btn-block" id="logoutBtn" style="margin-bottom:.45rem;">Sign Out / Switch Role</button>
                    <button type="button" class="btn btn-outline btn-sm btn-block" id="resetDemoBtn" style="font-size:.76rem;opacity:.85;">Reset Seed Data</button>
                </div>
            </aside>
            <div class="sidebar-backdrop" id="sidebarBackdrop"></div>
            <div class="main-wrapper">
                <header class="topbar no-print">
                    <div class="topbar-left">
                        <button type="button" class="menu-toggle" id="menuToggle" aria-label="Toggle menu">
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
                        </button>
                        <div>
                            <h1 class="page-heading">${esc(meta.title)}</h1>
                            <p class="page-subheading">${esc(meta.sub)}</p>
                        </div>
                    </div>
                    <div class="topbar-right">
                        <span class="role-pill badge ${roleBadgeClass(role)}">Role: ${esc(role)}</span>
                        <span class="project-tag">SEPM AAT-2 &middot; 1MJ24CD044</span>
                    </div>
                </header>
                <main class="main-content">
                    ${flashHtml}
                    ${bodyHtml}
                </main>
                <footer class="app-footer no-print">
                    <span>Health Checkup Record Management System &mdash; SEPM AAT-2 (USN: 1MJ24CD044)</span>
                    <span>Vercel Interactive Demo (PHP + MySQL source in GitHub)</span>
                </footer>
            </div>
        </div>`;
    }

    // =========================================================================
    // Event Binding
    // =========================================================================
    function bindEvents() {
        const app = document.getElementById('app');

        if (!state.user) {
            const loginForm = document.getElementById('loginForm');
            if (loginForm) {
                attachLiveClear(loginForm);
                loginForm.addEventListener('submit', (e) => {
                    e.preventDefault();
                    const uInp = loginForm.querySelector('[name="username"]');
                    const pInp = loginForm.querySelector('[name="password"]');
                    const rInp = loginForm.querySelector('[name="role_hint"]');
                    const uVal = uInp.value.trim();
                    const pVal = pInp.value;
                    const rVal = rInp.value;

                    if (!uVal) { showFieldError(uInp, 'Username is required.'); return; }
                    if (!pVal) { showFieldError(pInp, 'Password is required.'); return; }

                    const match = DEMO_ACCOUNTS.find((a) => a.username === uVal && a.password === pVal);
                    if (!match) {
                        setFlash('error', 'Invalid username or password.');
                        render();
                        return;
                    }
                    if (rVal && match.role !== rVal) {
                        setFlash('error', `Selected role (${rVal}) does not match account (${match.role}).`);
                        render();
                        return;
                    }
                    state.user = match;
                    saveUser(match);
                    state.page = 'dashboard';
                    setFlash('success', `Signed in as ${match.full_name} (${match.role}).`);
                    render();
                });
            }

            app.querySelectorAll('[data-demo-user]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const uname = btn.getAttribute('data-demo-user');
                    const match = DEMO_ACCOUNTS.find((a) => a.username === uname);
                    if (match) {
                        state.user = match;
                        saveUser(match);
                        state.page = 'dashboard';
                        setFlash('success', `Signed in as ${match.full_name} (${match.role}).`);
                        render();
                    }
                });
            });
            return;
        }

        // Sidebar mobile toggle
        const sidebar = document.getElementById('sidebar');
        const backdrop = document.getElementById('sidebarBackdrop');
        const menuToggle = document.getElementById('menuToggle');
        if (menuToggle && sidebar) {
            menuToggle.addEventListener('click', () => {
                sidebar.classList.toggle('open');
                if (backdrop) backdrop.classList.toggle('open');
            });
        }
        if (backdrop) {
            backdrop.addEventListener('click', () => {
                sidebar.classList.remove('open');
                backdrop.classList.remove('open');
            });
        }

        const dismissFlash = document.getElementById('dismissFlash');
        if (dismissFlash) {
            dismissFlash.addEventListener('click', () => {
                state.flash = null;
                render();
            });
        }

        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => {
                state.user = null;
                saveUser(null);
                state.editPatientId = null;
                state.editCheckupId = null;
                state.historyPatientId = '';
                setFlash('info', 'Signed out. Select a role to sign back in.');
                render();
            });
        }

        const resetDemoBtn = document.getElementById('resetDemoBtn');
        if (resetDemoBtn) {
            resetDemoBtn.addEventListener('click', () => {
                state.db = createSeedData();
                saveDB(state.db);
                state.editPatientId = null;
                state.editCheckupId = null;
                setFlash('success', 'Demo dataset reset to initial seed records.');
                render();
            });
        }

        app.querySelectorAll('[data-nav]').forEach((el) => {
            el.addEventListener('click', (e) => {
                e.preventDefault();
                state.flash = null;
                state.editPatientId = null;
                state.editCheckupId = null;
                navigate(el.getAttribute('data-nav'));
            });
        });

        app.querySelectorAll('[data-open-history]').forEach((el) => {
            el.addEventListener('click', (e) => {
                e.preventDefault();
                state.flash = null;
                navigate('history', { historyPatientId: el.getAttribute('data-open-history') });
            });
        });

        // Patient Form & Actions
        const dobInput = document.getElementById('date_of_birth');
        const agePreview = document.getElementById('age_preview');
        function refreshAge() {
            if (!dobInput || !agePreview) return;
            const age = computeAge(dobInput.value);
            if (age === null) agePreview.textContent = 'Select a Date of Birth to preview age';
            else if (age < 0) agePreview.textContent = 'Invalid: Date of birth cannot be in the future';
            else if (age > 125) agePreview.textContent = 'Invalid: Age exceeds realistic limit (125 yrs)';
            else agePreview.textContent = `Calculated Age: ${age} year${age === 1 ? '' : 's'}`;
        }
        if (dobInput && agePreview) {
            dobInput.addEventListener('input', refreshAge);
            dobInput.addEventListener('change', refreshAge);
            refreshAge();
        }

        const patientForm = document.getElementById('patientForm');
        if (patientForm) {
            attachLiveClear(patientForm);
            patientForm.addEventListener('submit', (e) => {
                e.preventDefault();
                let valid = true;
                const mode = patientForm.querySelector('[name="mode"]').value;
                const pidInp = patientForm.querySelector('[name="patient_id"]');
                const nameInp = patientForm.querySelector('[name="name"]');
                const dobInp = patientForm.querySelector('[name="date_of_birth"]');
                const genderInp = patientForm.querySelector('[name="gender"]');
                const phoneInp = patientForm.querySelector('[name="phone"]');

                const pid = pidInp.value.trim().toUpperCase();
                const name = nameInp.value.trim();
                const dob = dobInp.value;
                const gender = genderInp.value;
                const phone = phoneInp.value.trim();

                if (mode === 'create' && !/^[A-Za-z0-9\-]{3,20}$/.test(pid)) {
                    showFieldError(pidInp, 'Patient ID must be 3–20 characters (e.g., PAT-1007).');
                    valid = false;
                } else if (mode === 'create' && findPatient(pid)) {
                    showFieldError(pidInp, `Patient ID "${pid}" already exists.`);
                    valid = false;
                }
                if (name.length < 2 || name.length > 100 || !/^[A-Za-z][A-Za-z\s.'-]{1,99}$/.test(name)) {
                    showFieldError(nameInp, 'Enter a valid full name (2–100 characters; letters and spaces only).');
                    valid = false;
                }
                const age = computeAge(dob);
                if (age === null || age < 0 || age > 125) {
                    showFieldError(dobInp, 'Enter a valid date of birth (age 0–125, not in future).');
                    valid = false;
                }
                if (!['Male', 'Female', 'Other'].includes(gender)) {
                    showFieldError(genderInp, 'Please select a gender.');
                    valid = false;
                }
                const digits = phone.replace(/[\s\-+()]/g, '');
                if (!/^\d{10,15}$/.test(digits)) {
                    showFieldError(phoneInp, 'Enter a valid phone number containing 10 to 15 digits.');
                    valid = false;
                } else {
                    const dupPhone = state.db.patients.find((p) => {
                        if (mode === 'update' && p.patient_id === pid) return false;
                        return p.phone.replace(/[\s\-+()]/g, '') === digits;
                    });
                    if (dupPhone) {
                        showFieldError(phoneInp, `Phone number is already registered to ${dupPhone.patient_id}.`);
                        valid = false;
                    }
                }
                if (!valid) return;

                if (mode === 'create') {
                    state.db.patients.push({ patient_id: pid, name, date_of_birth: dob, gender, phone });
                    state.registeredBanner = { patient_id: pid, name, age };
                } else {
                    const existing = findPatient(pid);
                    if (existing) {
                        existing.name = name;
                        existing.date_of_birth = dob;
                        existing.gender = gender;
                        existing.phone = phone;
                        setFlash('success', `Updated patient "${name}" (${pid}).`);
                    }
                    state.editPatientId = null;
                }
                saveDB(state.db);
                render();
            });
        }

        const cancelEditPt = document.getElementById('cancelEditPatient');
        if (cancelEditPt) {
            cancelEditPt.addEventListener('click', () => { state.editPatientId = null; render(); });
        }

        app.querySelectorAll('[data-edit-patient]').forEach((btn) => {
            btn.addEventListener('click', () => {
                state.editPatientId = btn.getAttribute('data-edit-patient');
                render();
            });
        });

        app.querySelectorAll('[data-delete-patient]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const pid = btn.getAttribute('data-delete-patient');
                if (confirm(`Delete patient ${pid}?`)) {
                    state.db.patients = state.db.patients.filter((p) => p.patient_id !== pid);
                    saveDB(state.db);
                    setFlash('success', `Patient ${pid} removed.`);
                    render();
                }
            });
        });

        const patientFilterInput = document.getElementById('patientFilterInput');
        if (patientFilterInput) {
            patientFilterInput.addEventListener('input', () => {
                const term = patientFilterInput.value.trim().toLowerCase();
                app.querySelectorAll('[data-patient-row]').forEach((row) => {
                    const hay = row.getAttribute('data-search') || '';
                    row.style.display = (!term || hay.includes(term)) ? '' : 'none';
                });
            });
        }
        const patientFilterForm = document.getElementById('patientFilterForm');
        if (patientFilterForm) {
            patientFilterForm.addEventListener('submit', (e) => {
                e.preventDefault();
                state.patientFilter = document.getElementById('patientFilterInput').value;
                render();
            });
        }
        const resetPatientFilter = document.getElementById('resetPatientFilter');
        if (resetPatientFilter) {
            resetPatientFilter.addEventListener('click', () => { state.patientFilter = ''; render(); });
        }

        // Checkup Form & Actions
        const checkupForm = document.getElementById('checkupForm');
        if (checkupForm) {
            attachLiveClear(checkupForm);
            checkupForm.addEventListener('submit', (e) => {
                e.preventDefault();
                let valid = true;
                const cid = parseInt(checkupForm.querySelector('[name="checkup_id"]').value, 10) || 0;
                const ptSel = checkupForm.querySelector('[name="patient_id"]');
                const docSel = checkupForm.querySelector('[name="doctor_id"]');
                const cDateInp = checkupForm.querySelector('[name="checkup_date"]');
                const bpInp = checkupForm.querySelector('[name="blood_pressure"]');
                const wtInp = checkupForm.querySelector('[name="weight_kg"]');
                const diagInp = checkupForm.querySelector('[name="diagnosis"]');
                const nvInp = checkupForm.querySelector('[name="next_visit_date"]');

                if (!ptSel.value) { showFieldError(ptSel, 'Please select a registered patient.'); valid = false; }
                if (!docSel.value) { showFieldError(docSel, 'Please select the attending doctor.'); valid = false; }
                if (!cDateInp.value || cDateInp.value > todayISO()) {
                    showFieldError(cDateInp, 'Checkup date is required and cannot be in the future.');
                    valid = false;
                }

                let bpNormalized = bpInp.value.trim();
                const bpMatch = bpNormalized.match(/^(\d{2,3})\s*\/\s*(\d{2,3})$/);
                if (!bpMatch) {
                    showFieldError(bpInp, 'Use Systolic/Diastolic format (e.g., 120/80).');
                    valid = false;
                } else {
                    const sys = parseInt(bpMatch[1], 10);
                    const dia = parseInt(bpMatch[2], 10);
                    if (sys < 60 || sys > 260 || dia < 35 || dia > 160 || sys <= dia) {
                        showFieldError(bpInp, 'BP must be 60–260 / 35–160 mmHg with systolic > diastolic.');
                        valid = false;
                    } else {
                        bpNormalized = `${sys}/${dia}`;
                    }
                }

                const wt = parseFloat(wtInp.value);
                if (isNaN(wt) || wt <= 0 || wt > 350) {
                    showFieldError(wtInp, 'Enter a positive weight between 0.5 and 350 kg.');
                    valid = false;
                }
                if (diagInp.value.trim().length < 4) {
                    showFieldError(diagInp, 'Enter diagnosis/observations (at least 4 characters).');
                    valid = false;
                }
                if (nvInp.value && cDateInp.value && nvInp.value < cDateInp.value) {
                    showFieldError(nvInp, 'Next visit date cannot be earlier than checkup date.');
                    valid = false;
                }
                if (!valid) return;

                if (cid === 0) {
                    const newId = state.db.nextCheckupId++;
                    state.db.checkups.push({
                        checkup_id: newId,
                        patient_id: ptSel.value,
                        doctor_id: docSel.value,
                        checkup_date: cDateInp.value,
                        blood_pressure: bpNormalized,
                        weight_kg: Math.round(wt * 100) / 100,
                        diagnosis: diagInp.value.trim(),
                        next_visit_date: nvInp.value || null
                    });
                    setFlash('success', `Checkup #${newId} recorded for patient ${ptSel.value}.`);
                } else {
                    const existing = state.db.checkups.find((c) => c.checkup_id === cid);
                    if (existing) {
                        existing.patient_id = ptSel.value;
                        existing.doctor_id = docSel.value;
                        existing.checkup_date = cDateInp.value;
                        existing.blood_pressure = bpNormalized;
                        existing.weight_kg = Math.round(wt * 100) / 100;
                        existing.diagnosis = diagInp.value.trim();
                        existing.next_visit_date = nvInp.value || null;
                        setFlash('success', `Checkup #${cid} updated.`);
                    }
                    state.editCheckupId = null;
                }
                state.preselectPatientId = '';
                saveDB(state.db);
                render();
            });
        }

        const cancelEditChk = document.getElementById('cancelEditCheckup');
        if (cancelEditChk) {
            cancelEditChk.addEventListener('click', () => { state.editCheckupId = null; render(); });
        }

        app.querySelectorAll('[data-edit-checkup]').forEach((btn) => {
            btn.addEventListener('click', () => {
                navigate('checkups', { editCheckupId: parseInt(btn.getAttribute('data-edit-checkup'), 10) });
            });
        });

        app.querySelectorAll('[data-add-test-for]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const cid = parseInt(btn.getAttribute('data-add-test-for'), 10);
                state.testFilterCheckupId = cid;
                navigate('test_results', { preselectCheckupId: cid });
            });
        });

        app.querySelectorAll('[data-log-checkup-for]').forEach((btn) => {
            btn.addEventListener('click', () => {
                navigate('checkups', { preselectPatientId: btn.getAttribute('data-log-checkup-for') });
            });
        });

        // Lab / Test Results
        const testContainer = document.getElementById('testRowsContainer');
        const addTestRowBtn = document.getElementById('addTestRowBtn');
        function refreshRemoveButtons() {
            if (!testContainer) return;
            const rows = testContainer.querySelectorAll('.test-row');
            rows.forEach((r) => {
                const b = r.querySelector('.remove-test-row');
                if (b) b.disabled = rows.length <= 1;
            });
        }
        if (testContainer && addTestRowBtn) {
            addTestRowBtn.addEventListener('click', () => {
                const clone = testContainer.querySelector('.test-row').cloneNode(true);
                clone.querySelectorAll('input').forEach((inp) => { inp.value = ''; clearFieldError(inp); });
                testContainer.appendChild(clone);
                attachLiveClear(clone);
                refreshRemoveButtons();
            });
            testContainer.addEventListener('click', (e) => {
                const rm = e.target.closest('.remove-test-row');
                if (!rm) return;
                if (testContainer.querySelectorAll('.test-row').length > 1) {
                    rm.closest('.test-row').remove();
                    refreshRemoveButtons();
                }
            });
        }

        const testForm = document.getElementById('testResultForm');
        if (testForm) {
            attachLiveClear(testForm);
            testForm.addEventListener('submit', (e) => {
                e.preventDefault();
                let valid = true;
                const cidSel = testForm.querySelector('[name="checkup_id"]');
                const cid = parseInt(cidSel.value, 10) || 0;
                if (!cid) { showFieldError(cidSel, 'Please select the linked checkup record.'); valid = false; }

                const newRows = [];
                testForm.querySelectorAll('.test-row').forEach((row) => {
                    const n = row.querySelector('[name="test_name[]"]');
                    const v = row.querySelector('[name="result_value[]"]');
                    const u = row.querySelector('[name="unit[]"]');
                    if (n.value.trim().length < 2) { showFieldError(n, 'Test name is required.'); valid = false; }
                    if (!v.value.trim()) { showFieldError(v, 'Result value is required.'); valid = false; }
                    if (!u.value.trim()) { showFieldError(u, 'Unit is required.'); valid = false; }
                    newRows.push({ test_name: n.value.trim(), result_value: v.value.trim(), unit: u.value.trim() });
                });
                if (!valid) return;

                newRows.forEach((item) => {
                    state.db.test_results.push({
                        result_id: state.db.nextResultId++,
                        checkup_id: cid,
                        test_name: item.test_name,
                        result_value: item.result_value,
                        unit: item.unit
                    });
                });
                saveDB(state.db);
                state.testFilterCheckupId = cid;
                state.preselectCheckupId = cid;
                setFlash('success', `${newRows.length} lab test result(s) saved for Checkup #${cid}.`);
                render();
            });
        }

        app.querySelectorAll('[data-delete-result]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const rid = parseInt(btn.getAttribute('data-delete-result'), 10);
                if (confirm(`Delete test result #${rid}?`)) {
                    state.db.test_results = state.db.test_results.filter((r) => r.result_id !== rid);
                    saveDB(state.db);
                    setFlash('success', `Test result #${rid} deleted.`);
                    render();
                }
            });
        });

        const clearTestFilter = document.getElementById('clearTestFilter');
        if (clearTestFilter) {
            clearTestFilter.addEventListener('click', () => { state.testFilterCheckupId = 0; render(); });
        }

        // History Search & Controls
        const historyForm = document.getElementById('historySearchForm');
        if (historyForm) {
            historyForm.addEventListener('submit', (e) => {
                e.preventDefault();
                state.historyQuery = document.getElementById('historySearchInput').value;
                state.historyPatientId = '';
                render();
            });
        }
        const clearHist = document.getElementById('clearHistorySearch');
        if (clearHist) {
            clearHist.addEventListener('click', () => {
                state.historyQuery = '';
                state.historyPatientId = '';
                render();
            });
        }
        const toggleOrder = document.getElementById('toggleHistoryOrder');
        if (toggleOrder) {
            toggleOrder.addEventListener('click', () => {
                state.historyOrder = state.historyOrder === 'asc' ? 'desc' : 'asc';
                render();
            });
        }

        // Doctor Form & Delete
        const doctorForm = document.getElementById('doctorForm');
        if (doctorForm) {
            attachLiveClear(doctorForm);
            doctorForm.addEventListener('submit', (e) => {
                e.preventDefault();
                let valid = true;
                const dInp = doctorForm.querySelector('[name="doctor_id"]');
                const nInp = doctorForm.querySelector('[name="name"]');
                const sInp = doctorForm.querySelector('[name="specialization"]');
                const eInp = doctorForm.querySelector('[name="email"]');
                const did = dInp.value.trim().toUpperCase();
                const name = nInp.value.trim();
                const spec = sInp.value.trim();
                const email = eInp.value.trim();

                if (!/^[A-Za-z0-9\-]{3,20}$/.test(did)) { showFieldError(dInp, 'Doctor ID must be 3–20 characters.'); valid = false; }
                else if (findDoctor(did)) { showFieldError(dInp, `Doctor ID "${did}" already exists.`); valid = false; }
                if (name.length < 2) { showFieldError(nInp, 'Doctor name is required.'); valid = false; }
                if (spec.length < 2) { showFieldError(sInp, 'Specialization is required.'); valid = false; }
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showFieldError(eInp, 'Enter a valid email address.'); valid = false; }
                if (!valid) return;

                state.db.doctors.push({ doctor_id: did, name, specialization: spec, email });
                saveDB(state.db);
                setFlash('success', `Doctor "${name}" added.`);
                render();
            });
        }

        app.querySelectorAll('[data-delete-doctor]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const did = btn.getAttribute('data-delete-doctor');
                if (confirm(`Delete doctor ${did}?`)) {
                    state.db.doctors = state.db.doctors.filter((d) => d.doctor_id !== did);
                    saveDB(state.db);
                    setFlash('success', `Doctor ${did} deleted.`);
                    render();
                }
            });
        });
    }

    function render() {
        const app = document.getElementById('app');
        app.innerHTML = state.user ? renderAppShell() : renderLogin();
        bindEvents();
    }

    render();
})();
