/**
 * MediCare EHR — Interactive Vercel Cloud Demo
 * Health Checkup Record Management System (SEPM AAT-2 | USN: 1MJ24CD044)
 *
 * Syncs with the PHP + MySQL implementation: individual patient signup & login,
 * self-entered intake details, Receptionist checkup booking, Doctor vitals/diagnosis,
 * Lab Technician multi-row results, dynamic age calculation, and print reports.
 */

(function () {
    'use strict';

    const STORAGE_KEY = 'medicare_ehr_demo_v2';
    const SESSION_KEY = 'medicare_ehr_session_v2';

    const ROLE_PERMISSIONS = {
        Admin: [
            'dashboard', 'patients_view', 'patients_manage',
            'doctors_view', 'doctors_manage', 'checkups_view', 'checkups_manage',
            'tests_view', 'tests_manage', 'history_view_all'
        ],
        Receptionist: [
            'dashboard', 'patients_view', 'patients_manage',
            'doctors_view', 'checkups_view', 'checkups_book', 'history_view_all'
        ],
        Doctor: [
            'dashboard', 'patients_view', 'doctors_view',
            'checkups_view', 'checkups_manage', 'tests_view', 'history_view_all'
        ],
        'Lab Technician': [
            'dashboard', 'patients_view', 'checkups_view',
            'tests_view', 'tests_manage', 'history_view_all'
        ],
        Patient: ['dashboard', 'patient_portal', 'history_view_own']
    };

    const STAFF_ACCOUNTS = [
        { user_id: 1, username: 'admin', password: 'password', full_name: 'System Administrator', role: 'Admin', linked_doctor_id: null, linked_patient_id: null, desc: 'Full access: manage doctors, patients, checkups & lab tests' },
        { user_id: 2, username: 'reception', password: 'password', full_name: 'Kavya Sharma (Front Desk)', role: 'Receptionist', linked_doctor_id: null, linked_patient_id: null, desc: 'Register/verify patients, view intake notes & book checkups' },
        { user_id: 3, username: 'doctor', password: 'password', full_name: 'Dr. Ananya Rao', role: 'Doctor', linked_doctor_id: 'DOC-101', linked_patient_id: null, desc: 'Review patient intake notes, record vitals, diagnosis & follow-ups' },
        { user_id: 4, username: 'labtech', password: 'password', full_name: 'Suresh Babu (Lab Tech)', role: 'Lab Technician', linked_doctor_id: null, linked_patient_id: null, desc: 'Enter & manage lab test results linked to checkups' }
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
                { patient_id: 'PAT-1001', name: 'Aarav Sharma', date_of_birth: '1991-04-18', gender: 'Male', phone: '9845011223', username: 'patient', password: 'password', intake_notes: 'No known drug allergies. Prefer morning checkups; mild seasonal sinus sensitivity.' },
                { patient_id: 'PAT-1002', name: 'Priya Deshmukh', date_of_birth: '1986-11-05', gender: 'Female', phone: '9880234567', username: 'priya', password: 'password', intake_notes: 'Reporting afternoon fatigue; vegetarian diet, family history of Type 2 diabetes.' },
                { patient_id: 'PAT-1003', name: 'Karthik Reddy', date_of_birth: '1974-07-22', gender: 'Male', phone: '9900147852', username: 'karthik', password: 'password', intake_notes: 'Monitoring home BP twice weekly; occasional mild morning headache.' },
                { patient_id: 'PAT-1004', name: 'Sneha Iyer', date_of_birth: '1998-02-14', gender: 'Female', phone: '9741258963', username: 'sneha', password: 'password', intake_notes: 'Taking prescribed iron tablets after lunch; experiencing improved energy levels.' },
                { patient_id: 'PAT-1005', name: 'Mohammed Farhan', date_of_birth: '1965-09-30', gender: 'Male', phone: '9611369258', username: 'farhan', password: 'password', intake_notes: 'Sensitive to dust and cold air; carries rescue inhaler.' },
                { patient_id: 'PAT-1006', name: 'Divya Menon', date_of_birth: '2003-06-12', gender: 'Female', phone: '9844785123', username: 'divya', password: 'password', intake_notes: 'Annual college sports fitness clearance; no current symptoms.' }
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
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(db)); } catch (e) {}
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
        if (!user) localStorage.removeItem(SESSION_KEY);
        else localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    }

    const state = {
        db: loadDB(),
        user: loadUser(),
        authView: 'login', // 'login' | 'register'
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
        return (ROLE_PERMISSIONS[state.user.role] || []).includes(perm);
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
        if (mDiff < 0 || (mDiff === 0 && today.getDate() < birth.getDate())) age--;
        return age;
    }

    function formatDate(dateStr) {
        if (!dateStr) return '—';
        const parts = dateStr.split('-').map(Number);
        if (parts.length !== 3 || parts.some(isNaN)) return esc(dateStr);
        return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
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

    function isUsernameTaken(username, excludePatientId) {
        if (STAFF_ACCOUNTS.some((a) => a.username === username)) return true;
        return state.db.patients.some((p) => p.patient_id !== excludePatientId && p.username === username);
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
        if (err) { err.textContent = ''; err.classList.remove('visible'); }
    }

    function attachLiveClear(form) {
        form.querySelectorAll('input, select, textarea').forEach((el) => {
            el.addEventListener('input', () => clearFieldError(el));
            el.addEventListener('change', () => clearFieldError(el));
        });
    }

    // =========================================================================
    // Auth Views (Login + Register New Patient)
    // =========================================================================
    function renderLogin() {
        document.body.className = 'auth-page';
        const flashHtml = state.flash
            ? `<div class="alert alert-${esc(state.flash.type)}" role="alert"><span>${esc(state.flash.message)}</span></div>`
            : '';
        const demoRows = [
            ...STAFF_ACCOUNTS,
            { role: 'Patient', username: 'patient', password: 'password', desc: 'Update own phone/intake notes & view history (Aarav Sharma · PAT-1001)' }
        ];

        return `
        <div class="auth-container">
            <section class="auth-hero">
                <div>
                    <div style="display:flex;align-items:center;gap:.75rem;margin-bottom:1.1rem;">
                        <div class="brand-logo" style="width:46px;height:46px;background:rgba(255,255,255,.16);">
                            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
                        </div>
                        <div>
                            <div style="font-size:1.25rem;font-weight:800;letter-spacing:-.02em;">MediCare EHR</div>
                            <div style="font-size:.82rem;opacity:.85;">Health Checkup Record Management System</div>
                        </div>
                    </div>
                    <p style="font-size:.93rem;opacity:.92;margin:0 0 1rem;">
                        Individual patient accounts with self-entered intake details, Receptionist checkup booking, Doctor vitals &amp; diagnosis, Lab results, and dynamic age calculation.
                    </p>
                    <div style="font-size:.78rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;opacity:.8;">
                        Quick Demo Role Switcher (1-Click Sign In)
                    </div>
                    <div class="demo-grid">
                        ${demoRows.map((acc) => `
                            <button type="button" class="demo-role-btn" data-demo-user="${esc(acc.username)}">
                                <div><strong>${esc(acc.role)}</strong><small>${esc(acc.desc)}</small></div>
                                <span class="mono" style="font-size:.76rem;background:rgba(255,255,255,.16);padding:.2rem .5rem;border-radius:6px;">${esc(acc.username)}</span>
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
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:.75rem;flex-wrap:wrap;margin-bottom:1rem;">
                    <div>
                        <h1 style="margin:0 0 .25rem;font-size:1.5rem;">Sign In</h1>
                        <p style="margin:0;color:var(--text-subtle);font-size:.9rem;">Staff or registered patient login, or quick demo role.</p>
                    </div>
                    <button type="button" class="btn btn-secondary btn-sm" id="goRegisterBtn">New Patient? Register</button>
                </div>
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
                        <input type="text" class="form-control" id="username" name="username" value="admin" placeholder="e.g., admin, reception, doctor, labtech, patient, priya" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="password">Password <span class="required-star">*</span></label>
                        <input type="password" class="form-control" id="password" name="password" value="password" required>
                        <span class="field-hint">Pre-filled with demo credentials (<code>admin</code> / <code>password</code>).</span>
                    </div>
                    <button type="submit" class="btn btn-primary btn-block" style="padding:.72rem 1rem;">Sign In to Portal</button>
                </form>

                <div style="margin-top:1.15rem;padding:.85rem;background:var(--surface-muted);border:1px solid var(--border);border-radius:var(--radius-sm);display:flex;justify-content:space-between;align-items:center;gap:.75rem;flex-wrap:wrap;">
                    <span style="font-size:.86rem;color:var(--text-muted);">New patient? Create your own login &amp; password.</span>
                    <button type="button" class="btn btn-outline btn-sm" id="goRegisterBtn2">Register New Patient</button>
                </div>

                <div style="margin-top:1.15rem;padding-top:1rem;border-top:1px solid var(--border);">
                    <div style="font-size:.78rem;font-weight:700;color:var(--text-subtle);text-transform:uppercase;letter-spacing:.05em;margin-bottom:.5rem;">
                        Demo Credentials Reference (Password: <code>password</code>)
                    </div>
                    <div class="table-responsive">
                        <table class="table" style="font-size:.81rem;">
                            <thead><tr><th>Role</th><th>Username</th><th>Password</th></tr></thead>
                            <tbody>
                            ${demoRows.map((acc) => `
                                <tr>
                                    <td><span class="badge ${roleBadgeClass(acc.role)}">${esc(acc.role)}</span></td>
                                    <td class="mono">${esc(acc.username)}</td>
                                    <td class="mono">${esc(acc.password)}</td>
                                </tr>
                            `).join('')}
                            <tr><td><span class="badge badge-patient">Patient #2</span></td><td class="mono">priya</td><td class="mono">password</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </section>
        </div>`;
    }

    function renderRegister() {
        document.body.className = 'auth-page';
        const nextPid = suggestNextPatientId();
        return `
        <div class="auth-container" style="max-width:960px;">
            <section class="auth-hero">
                <div>
                    <div style="display:flex;align-items:center;gap:.75rem;margin-bottom:1.1rem;">
                        <div class="brand-logo" style="width:46px;height:46px;background:rgba(255,255,255,.16);">
                            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
                        </div>
                        <div>
                            <div style="font-size:1.25rem;font-weight:800;letter-spacing:-.02em;">Patient Self-Registration</div>
                            <div style="font-size:.82rem;opacity:.85;">MediCare EHR &middot; SEPM AAT-2</div>
                        </div>
                    </div>
                    <p style="font-size:.93rem;opacity:.92;margin:0 0 1rem;">Create your personal patient account with your own username and password. Once signed in, you can:</p>
                    <ul style="margin:0 0 1.2rem 1.15rem;padding:0;font-size:.9rem;line-height:1.7;opacity:.92;">
                        <li>Enter and update your contact phone &amp; intake symptoms/allergies</li>
                        <li>Share intake details automatically with your Doctor &amp; Receptionist</li>
                        <li>View your chronological checkup history, vitals, and lab results</li>
                        <li>Track upcoming follow-ups and print clinical reports</li>
                    </ul>
                    <div style="padding:.85rem;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.22);border-radius:10px;font-size:.85rem;">
                        <strong>Assigned Patient ID:</strong>
                        <span class="mono" style="margin-left:.35rem;background:rgba(255,255,255,.18);padding:.15rem .45rem;border-radius:6px;">${esc(nextPid)}</span>
                        <div style="margin-top:.35rem;opacity:.85;">Auto-generated uniquely for your medical record. Age is computed automatically from DOB.</div>
                    </div>
                </div>
                <div style="margin-top:1.35rem;padding-top:.9rem;border-top:1px solid rgba(255,255,255,.16);font-size:.8rem;opacity:.85;display:flex;justify-content:space-between;flex-wrap:wrap;gap:.5rem;">
                    <a href="#" id="backToLoginLink" style="color:#fff;text-decoration:underline;">&larr; Back to Sign In</a>
                    <span>USN: <strong>1MJ24CD044</strong></span>
                </div>
            </section>

            <section class="auth-card">
                <h1 style="margin:0 0 .25rem;font-size:1.45rem;">Create Patient Account</h1>
                <p style="margin:0 0 1.1rem;color:var(--text-subtle);font-size:.88rem;">Register with your own unique username and password.</p>
                <form id="patientRegisterForm" novalidate>
                    <div class="form-grid">
                        <div class="form-group">
                            <label class="form-label" for="reg_patient_id">Auto-Generated Patient ID</label>
                            <input type="text" class="form-control mono" id="reg_patient_id" value="${esc(nextPid)}" readonly>
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="reg_username">Patient Username <span class="required-star">*</span></label>
                            <input type="text" class="form-control mono" id="reg_username" name="username" placeholder="e.g., rahul.k" required>
                        </div>
                    </div>
                    <div class="form-grid">
                        <div class="form-group">
                            <label class="form-label" for="reg_password">Password <span class="required-star">*</span></label>
                            <input type="password" class="form-control" id="reg_password" name="password" placeholder="Min 6 characters" required>
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="reg_confirm_password">Confirm Password <span class="required-star">*</span></label>
                            <input type="password" class="form-control" id="reg_confirm_password" name="confirm_password" placeholder="Re-enter password" required>
                        </div>
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="reg_name">Full Name <span class="required-star">*</span></label>
                        <input type="text" class="form-control" id="reg_name" name="name" placeholder="e.g., Rahul Kulkarni" required>
                    </div>
                    <div class="form-grid">
                        <div class="form-group">
                            <label class="form-label" for="date_of_birth">Date of Birth <span class="required-star">*</span></label>
                            <input type="date" class="form-control" id="date_of_birth" name="date_of_birth" max="${todayISO()}" required>
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="reg_gender">Gender <span class="required-star">*</span></label>
                            <select class="form-control" id="reg_gender" name="gender" required>
                                <option value="">-- Select Gender --</option>
                                <option value="Male">Male</option><option value="Female">Female</option><option value="Other">Other</option>
                            </select>
                        </div>
                    </div>
                    <div class="form-group"><div class="age-preview-box" id="age_preview">Select a Date of Birth to preview age</div></div>
                    <div class="form-group">
                        <label class="form-label" for="reg_phone">Phone Number <span class="required-star">*</span></label>
                        <input type="tel" class="form-control" id="reg_phone" name="phone" placeholder="e.g., 9845099887" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="reg_intake_notes">Personal Intake Notes / Symptoms / Allergies (Optional)</label>
                        <textarea class="form-control" id="reg_intake_notes" name="intake_notes" placeholder="Allergies, current medications, symptoms..." style="min-height:74px;"></textarea>
                    </div>
                    <button type="submit" class="btn btn-primary btn-block" style="padding:.72rem 1rem;">Register &amp; Sign In</button>
                </form>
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
            const myTestCount = db.test_results.filter((tr) => myVisits.some((v) => v.checkup_id === tr.checkup_id)).length;
            const upcoming = myVisits.filter((v) => v.next_visit_date && v.next_visit_date >= today);
            const latestWithBP = myVisits.find((v) => !!v.blood_pressure) || null;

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
                    <div class="actions-row">
                        <button type="button" class="btn btn-outline" data-nav="patient_profile" style="background:rgba(255,255,255,.15);color:#fff;border-color:rgba(255,255,255,.35);">Update Phone &amp; Intake</button>
                        <button type="button" class="btn btn-outline" data-nav="history" style="background:#fff;color:var(--primary-dark);border:none;">View Checkup History &amp; Print</button>
                    </div>
                </div>` : ''}
                <div class="card">
                    <div class="card-header">
                        <div><h2 class="card-title">My Intake Notes (Shared with Doctor &amp; Receptionist)</h2><p class="card-subtitle">Keep your contact phone and symptoms/allergies up to date before your visit</p></div>
                        <button type="button" class="btn btn-primary btn-sm" data-nav="patient_profile">Edit Profile &amp; Intake</button>
                    </div>
                    <div class="card-body">
                        ${patient && patient.intake_notes ? esc(patient.intake_notes) : '<span style="color:var(--text-subtle);font-style:italic;">No intake notes added yet. Click "Edit Profile &amp; Intake" to enter your symptoms or notes.</span>'}
                    </div>
                </div>
                <div class="stats-grid">
                    <div class="stat-card"><div><div class="stat-label">My Checkups</div><div class="stat-value">${myVisits.length}</div><div class="stat-note">Total recorded visits</div></div></div>
                    <div class="stat-card accent-blue"><div><div class="stat-label">Latest Blood Pressure</div><div class="stat-value">${latestWithBP ? esc(latestWithBP.blood_pressure) : '—'}</div><div class="stat-note">${latestWithBP ? 'Recorded ' + formatDate(latestWithBP.checkup_date) : 'No vitals yet'}</div></div></div>
                    <div class="stat-card accent-amber"><div><div class="stat-label">Upcoming Follow-Ups</div><div class="stat-value">${upcoming.length}</div><div class="stat-note">${upcoming.length ? 'Next: ' + formatDate(upcoming[0].next_visit_date) : 'None scheduled'}</div></div></div>
                    <div class="stat-card accent-emerald"><div><div class="stat-label">Lab Test Results</div><div class="stat-value">${myTestCount}</div><div class="stat-note">Diagnostic tests on file</div></div></div>
                </div>
                <div class="card">
                    <div class="card-header">
                        <div><h2 class="card-title">My Recent Checkups</h2><p class="card-subtitle">Read-only view of your personal clinical visits</p></div>
                        <button type="button" class="btn btn-primary btn-sm" data-nav="history">Open Complete Timeline</button>
                    </div>
                    <div class="card-body">
                        ${myVisits.length === 0 ? '<div class="empty-state">No checkup records are linked to your patient profile yet.</div>' : `
                        <div class="table-responsive"><table class="table">
                            <thead><tr><th>Checkup ID</th><th>Date</th><th>Doctor</th><th>BP (mmHg)</th><th>Weight</th><th>Diagnosis</th><th>Next Visit</th></tr></thead>
                            <tbody>
                            ${myVisits.map((v) => {
                                const doc = findDoctor(v.doctor_id);
                                return `<tr>
                                    <td class="mono">#${v.checkup_id}</td>
                                    <td>${formatDate(v.checkup_date)}</td>
                                    <td>${esc(doc ? doc.name : v.doctor_id)}<br><small style="color:var(--text-subtle);">${esc(doc ? doc.specialization : '')}</small></td>
                                    <td class="mono">${v.blood_pressure ? esc(v.blood_pressure) : 'Pending'}</td>
                                    <td>${v.weight_kg !== null && v.weight_kg !== '' ? esc(v.weight_kg) + ' kg' : 'Pending'}</td>
                                    <td>${v.diagnosis ? esc(v.diagnosis) : '<span class="badge badge-upcoming">Booked / Pending</span>'}</td>
                                    <td>${formatDate(v.next_visit_date)}</td>
                                </tr>`;
                            }).join('')}
                            </tbody>
                        </table></div>`}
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
                <div class="card-header"><div><h2 class="card-title">Quick Actions</h2><p class="card-subtitle">Actions available for your role (${esc(role)})</p></div></div>
                <div class="card-body"><div class="actions-row">
                    ${hasPermission('patients_manage') ? `<button type="button" class="btn btn-primary" data-nav="patients">+ Register New Patient</button>` : (hasPermission('patients_view') ? `<button type="button" class="btn btn-outline" data-nav="patients">View Patient Directory</button>` : '')}
                    ${hasPermission('checkups_manage') ? `<button type="button" class="btn btn-secondary" data-nav="checkups">+ Log Checkup &amp; Vitals</button>` : (hasPermission('checkups_book') ? `<button type="button" class="btn btn-secondary" data-nav="checkups">+ Book Patient Checkup</button>` : (hasPermission('checkups_view') ? `<button type="button" class="btn btn-outline" data-nav="checkups">View Checkup Records</button>` : ''))}
                    ${hasPermission('tests_manage') ? `<button type="button" class="btn btn-primary" data-nav="test_results">+ Enter Lab Test Results</button>` : (hasPermission('tests_view') ? `<button type="button" class="btn btn-outline" data-nav="test_results">View Lab Results</button>` : '')}
                    ${hasPermission('history_view_all') ? `<button type="button" class="btn btn-outline" data-nav="history">Search Patient History &amp; Print</button>` : ''}
                    ${hasPermission('doctors_manage') ? `<button type="button" class="btn btn-outline" data-nav="doctors">Manage Doctors</button>` : ''}
                </div></div>
            </div>
            <div class="grid-2">
                <section class="card">
                    <div class="card-header"><div><h2 class="card-title">Upcoming Follow-Ups</h2><p class="card-subtitle">Patients with scheduled next visit dates</p></div><button type="button" class="btn btn-outline btn-sm" data-nav="history">Search History</button></div>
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
                    <div class="card-header"><div><h2 class="card-title">Recent Checkups</h2><p class="card-subtitle">Latest clinical checkups recorded</p></div><button type="button" class="btn btn-outline btn-sm" data-nav="checkups">View All</button></div>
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
                                    <td>${c.blood_pressure ? `<span class="mono">${esc(c.blood_pressure)}</span> mmHg<br><small style="color:var(--text-subtle);">${esc(c.weight_kg)} kg</small>` : '<span class="badge badge-upcoming">Awaiting Vitals</span>'}</td>
                                    <td>${esc(doc ? doc.name : c.doctor_id)}</td>
                                </tr>`;
                            }).join('')}
                            </tbody>
                        </table></div>
                    </div>
                </section>
            </div>`;
    }

    function renderPatientProfile() {
        const pt = findPatient(state.user.linked_patient_id);
        if (!pt) return '<div class="alert alert-error">Patient profile not found.</div>';
        const age = computeAge(pt.date_of_birth);
        return `
        <div class="patient-summary-banner">
            <div>
                <h2>${esc(pt.name)}</h2>
                <div class="patient-meta-pills">
                    <span class="meta-pill mono">Patient ID: ${esc(pt.patient_id)}</span>
                    <span class="meta-pill mono">Login: @${esc(pt.username || '—')}</span>
                    <span class="meta-pill">DOB: ${formatDate(pt.date_of_birth)} (${esc(age)} yrs)</span>
                    <span class="meta-pill">${esc(pt.gender)}</span>
                </div>
            </div>
            <button type="button" class="btn btn-outline" data-nav="history" style="background:#fff;color:var(--primary-dark);border:none;">View My Checkup History</button>
        </div>
        <div class="grid-2">
            <section class="card">
                <div class="card-header"><div><h2 class="card-title">Update Personal &amp; Intake Details</h2><p class="card-subtitle">Doctors and Receptionists can view these notes during your visit</p></div></div>
                <div class="card-body">
                    <form id="patientIntakeForm" novalidate>
                        <div class="form-group">
                            <label class="form-label" for="profile_phone">Contact Phone Number <span class="required-star">*</span></label>
                            <input type="tel" class="form-control" id="profile_phone" name="phone" value="${esc(pt.phone)}" required>
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="intake_notes">Self-Entered Intake Details / Symptoms / Allergies</label>
                            <textarea class="form-control" id="intake_notes" name="intake_notes" style="min-height:130px;" placeholder="Describe symptoms, allergies, medications...">${esc(pt.intake_notes || '')}</textarea>
                            <span class="field-hint">Visible to your Doctor and Receptionist (password is never visible to staff).</span>
                        </div>
                        <div style="border-top:1px solid var(--border);margin:1.1rem 0 1rem;padding-top:1rem;">
                            <div style="font-size:.82rem;font-weight:700;color:var(--text-subtle);margin-bottom:.65rem;">Change Password (Optional)</div>
                            <div class="form-grid">
                                <div class="form-group"><label class="form-label" for="new_password">New Password</label><input type="password" class="form-control" id="new_password" name="new_password" placeholder="Leave blank to keep current"></div>
                                <div class="form-group"><label class="form-label" for="confirm_password">Confirm Password</label><input type="password" class="form-control" id="confirm_password" name="confirm_password" placeholder="Repeat new password"></div>
                            </div>
                        </div>
                        <button type="submit" class="btn btn-primary btn-block">Save Personal &amp; Intake Details</button>
                    </form>
                </div>
            </section>
            <section class="card">
                <div class="card-header"><div><h2 class="card-title">Registered Identity Summary</h2><p class="card-subtitle">Profile snapshot on file</p></div></div>
                <div class="card-body"><div class="table-responsive"><table class="table"><tbody>
                    <tr><th>Patient ID</th><td class="mono"><strong>${esc(pt.patient_id)}</strong></td></tr>
                    <tr><th>Login Username</th><td class="mono">${esc(pt.username || 'Not set')}</td></tr>
                    <tr><th>Full Name</th><td><strong>${esc(pt.name)}</strong></td></tr>
                    <tr><th>Date of Birth</th><td>${formatDate(pt.date_of_birth)}</td></tr>
                    <tr><th>Calculated Age</th><td><span class="badge badge-neutral">${esc(age)} years</span></td></tr>
                    <tr><th>Gender</th><td>${esc(pt.gender)}</td></tr>
                    <tr><th>Current Phone</th><td class="mono">${esc(pt.phone)}</td></tr>
                    <tr><th>Intake Notes</th><td>${pt.intake_notes ? esc(pt.intake_notes) : '<span style="color:var(--text-subtle);font-style:italic;">None entered</span>'}</td></tr>
                </tbody></table></div></div>
            </section>
        </div>`;
    }

    function renderPatients() {
        const canManage = hasPermission('patients_manage');
        const canBookOrLog = hasPermission('checkups_manage') || hasPermission('checkups_book');
        const editPt = canManage && state.editPatientId ? findPatient(state.editPatientId) : null;
        const q = state.patientFilter.trim().toLowerCase();
        const list = state.db.patients
            .filter((p) => !q || p.patient_id.toLowerCase().includes(q) || p.name.toLowerCase().includes(q) || p.phone.includes(q) || (p.username || '').toLowerCase().includes(q))
            .sort((a, b) => b.patient_id.localeCompare(a.patient_id));

        const formVals = editPt || { patient_id: suggestNextPatientId(), name: '', date_of_birth: '', gender: '', phone: '', username: '', intake_notes: '' };

        const regBanner = state.registeredBanner;
        state.registeredBanner = null;
        const regBannerHtml = regBanner ? `
        <div class="alert alert-success" role="status" style="flex-wrap:wrap;grid-column:1 / -1;">
            <div><strong>Patient Registered:</strong> ${esc(regBanner.name)} (<span class="mono">${esc(regBanner.patient_id)}</span>, Age ${esc(regBanner.age)} yrs${regBanner.username ? ', Login: ' + esc(regBanner.username) : ''}) has been saved.</div>
            <div class="actions-row" style="gap:.45rem;">
                <button type="button" class="btn btn-outline btn-sm" style="background:#fff;" data-open-history="${esc(regBanner.patient_id)}">View Patient Profile</button>
                ${canBookOrLog ? `<button type="button" class="btn btn-primary btn-sm" data-log-checkup-for="${esc(regBanner.patient_id)}">Book Checkup Now</button>` : ''}
            </div>
        </div>` : '';

        return `
        ${regBannerHtml}
        <div class="${canManage ? 'grid-sidebar-form' : ''}">
            ${canManage ? `
            <section class="card">
                <div class="card-header">
                    <div><h2 class="card-title">${editPt ? 'Verify / Edit Patient Record' : 'Register New Patient'}</h2><p class="card-subtitle">Unique ID, dynamic age &amp; optional patient login credentials</p></div>
                    ${editPt ? `<button type="button" class="btn btn-outline btn-sm" id="cancelEditPatient">Cancel Edit</button>` : ''}
                </div>
                <div class="card-body">
                    <form id="patientForm" novalidate>
                        <input type="hidden" name="mode" value="${editPt ? 'update' : 'create'}">
                        <div class="form-group"><label class="form-label" for="patient_id">Patient ID <span class="required-star">*</span></label><input type="text" class="form-control mono" id="patient_id" name="patient_id" value="${esc(formVals.patient_id)}" ${editPt ? 'readonly' : 'required'}></div>
                        <div class="form-group"><label class="form-label" for="name">Full Name <span class="required-star">*</span></label><input type="text" class="form-control" id="name" name="name" value="${esc(formVals.name)}" placeholder="e.g., Kavita Krishnan" required></div>
                        <div class="form-group"><label class="form-label" for="date_of_birth">Date of Birth <span class="required-star">*</span></label><input type="date" class="form-control" id="date_of_birth" name="date_of_birth" value="${esc(formVals.date_of_birth)}" max="${todayISO()}" required></div>
                        <div class="form-group"><div class="age-preview-box" id="age_preview">Select a Date of Birth to preview age</div></div>
                        <div class="form-grid">
                            <div class="form-group"><label class="form-label" for="gender">Gender <span class="required-star">*</span></label><select class="form-control" id="gender" name="gender" required><option value="">-- Select --</option>${['Male', 'Female', 'Other'].map((g) => `<option value="${g}" ${formVals.gender === g ? 'selected' : ''}>${g}</option>`).join('')}</select></div>
                            <div class="form-group"><label class="form-label" for="phone">Phone <span class="required-star">*</span></label><input type="tel" class="form-control" id="phone" name="phone" value="${esc(formVals.phone)}" placeholder="9845011223" required></div>
                        </div>
                        <div style="border-top:1px solid var(--border);margin:.75rem 0 1rem;padding-top:.85rem;">
                            <div style="font-size:.78rem;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--text-subtle);margin-bottom:.6rem;">Patient Portal Login (Optional)</div>
                            <div class="form-grid">
                                <div class="form-group"><label class="form-label" for="pt_username">Login Username</label><input type="text" class="form-control mono" id="pt_username" name="username" value="${esc(formVals.username || '')}" placeholder="e.g., kavita.k"></div>
                                <div class="form-group"><label class="form-label" for="pt_password">${editPt ? 'Reset Password' : 'Password'}</label><input type="password" class="form-control" id="pt_password" name="password" placeholder="${editPt ? 'Blank = keep current' : 'Min 6 chars'}"></div>
                            </div>
                            <div class="form-group" style="margin-bottom:0;"><label class="form-label" for="pt_intake_notes">Intake Notes / Symptoms</label><textarea class="form-control" id="pt_intake_notes" name="intake_notes" style="min-height:68px;">${esc(formVals.intake_notes || '')}</textarea></div>
                        </div>
                        <button type="submit" class="btn btn-primary btn-block">${editPt ? 'Save &amp; Verify Patient Changes' : 'Register Patient'}</button>
                    </form>
                </div>
            </section>` : ''}

            <section class="card">
                <div class="card-header">
                    <div><h2 class="card-title">Registered Patients (${list.length})</h2><p class="card-subtitle">Live age, login username &amp; patient-entered intake notes</p></div>
                    <form id="patientFilterForm" class="actions-row" style="gap:.4rem;">
                        <input type="text" class="form-control" id="patientFilterInput" value="${esc(state.patientFilter)}" placeholder="Quick search ID, name, phone..." style="width:220px;padding:.4rem .65rem;">
                        <button type="submit" class="btn btn-outline btn-sm">Search</button>
                        ${state.patientFilter ? `<button type="button" class="btn btn-outline btn-sm" id="resetPatientFilter">Reset</button>` : ''}
                    </form>
                </div>
                <div class="card-body" style="padding:0;">
                    ${list.length === 0 ? '<div class="empty-state">No matching patients found.</div>' : `
                    <div class="table-responsive"><table class="table">
                        <thead><tr><th>Patient ID</th><th>Name &amp; Login</th><th>DOB &amp; Age</th><th>Gender &amp; Phone</th><th>Patient-Entered Intake</th><th>Visits</th><th>Actions</th></tr></thead>
                        <tbody>
                        ${list.map((p) => {
                            const age = computeAge(p.date_of_birth);
                            const visits = state.db.checkups.filter((c) => c.patient_id === p.patient_id).length;
                            return `<tr data-patient-row="1" data-search="${esc((p.patient_id + ' ' + p.name + ' ' + p.phone + ' ' + (p.username || '')).toLowerCase())}">
                                <td class="mono"><strong>${esc(p.patient_id)}</strong></td>
                                <td><strong>${esc(p.name)}</strong>${p.username ? `<div class="mono" style="font-size:.75rem;color:var(--text-subtle);">@${esc(p.username)}</div>` : ''}</td>
                                <td><span>${formatDate(p.date_of_birth)}</span><br><span class="badge badge-neutral">${esc(age)} yrs</span></td>
                                <td><span>${esc(p.gender)}</span><br><span class="mono" style="font-size:.82rem;">${esc(p.phone)}</span></td>
                                <td style="max-width:240px;font-size:.82rem;color:var(--text-muted);">${p.intake_notes ? esc(p.intake_notes) : '<span style="color:var(--text-subtle);font-style:italic;">None entered</span>'}</td>
                                <td>${visits}</td>
                                <td>
                                    <div class="actions-row" style="gap:.35rem;">
                                        <button type="button" class="btn btn-outline btn-sm" data-open-history="${esc(p.patient_id)}">Profile</button>
                                        ${canBookOrLog ? `<button type="button" class="btn btn-primary btn-sm" data-log-checkup-for="${esc(p.patient_id)}">${hasPermission('checkups_manage') ? 'Checkup' : 'Book Checkup'}</button>` : ''}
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
        const canClinical = hasPermission('checkups_manage');
        const canBook = hasPermission('checkups_book');
        const canForm = canClinical || canBook;
        const isBookOnly = canBook && !canClinical;
        const canAddTests = hasPermission('tests_manage');

        const editChk = canClinical && state.editCheckupId ? state.db.checkups.find((c) => c.checkup_id === state.editCheckupId) : null;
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
        const sortedCheckups = [...state.db.checkups].sort((a, b) => b.checkup_date.localeCompare(a.checkup_date) || b.checkup_id - a.checkup_id);

        return `
        <div class="${canForm ? 'grid-sidebar-form' : ''}">
            ${canForm ? `
            <section class="card">
                <div class="card-header">
                    <div>
                        <h2 class="card-title">${isBookOnly ? 'Book Patient Checkup' : (editChk ? `Record / Edit Checkup #${editChk.checkup_id}` : 'Log Checkup & Vitals')}</h2>
                        <p class="card-subtitle">${isBookOnly ? 'Schedule a visit for a registered patient' : 'Review patient intake details, vitals &amp; clinical diagnosis'}</p>
                    </div>
                    ${editChk ? `<button type="button" class="btn btn-outline btn-sm" id="cancelEditCheckup">Cancel</button>` : ''}
                </div>
                <div class="card-body">
                    <form id="checkupForm" data-mode="${isBookOnly ? 'book' : 'clinical'}" novalidate>
                        <input type="hidden" name="checkup_id" value="${editChk ? editChk.checkup_id : 0}">
                        <div class="form-group">
                            <label class="form-label" for="chk_patient_id">Patient <span class="required-star">*</span></label>
                            <select class="form-control" id="chk_patient_id" name="patient_id" required>
                                <option value="">-- Select Patient --</option>
                                ${[...state.db.patients].sort((a, b) => a.name.localeCompare(b.name)).map((pt) => `
                                    <option value="${esc(pt.patient_id)}" data-intake="${esc(pt.intake_notes || '')}" data-phone="${esc(pt.phone)}" ${formVals.patient_id === pt.patient_id ? 'selected' : ''}>
                                        ${esc(pt.name)} (${esc(pt.patient_id)} &middot; ${computeAge(pt.date_of_birth)} yrs)
                                    </option>
                                `).join('')}
                            </select>
                        </div>
                        <div class="form-group" id="patientIntakePreviewBox" style="display:none;">
                            <div style="background:var(--accent-light);border:1px solid #bae6fd;border-radius:var(--radius-sm);padding:.75rem .9rem;font-size:.85rem;color:#0c4a6e;">
                                <div style="font-weight:700;margin-bottom:.25rem;">Patient-Entered Intake Details</div>
                                <div id="patientIntakePreviewText"></div>
                            </div>
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="chk_doctor_id">Attending Doctor <span class="required-star">*</span></label>
                            <select class="form-control" id="chk_doctor_id" name="doctor_id" required>
                                <option value="">-- Select Doctor --</option>
                                ${state.db.doctors.map((d) => `<option value="${esc(d.doctor_id)}" ${formVals.doctor_id === d.doctor_id ? 'selected' : ''}>${esc(d.name)} (${esc(d.specialization)})</option>`).join('')}
                            </select>
                        </div>
                        <div class="form-grid">
                            <div class="form-group"><label class="form-label" for="checkup_date">${isBookOnly ? 'Appointment Date' : 'Checkup Date'} <span class="required-star">*</span></label><input type="date" class="form-control" id="checkup_date" name="checkup_date" value="${esc(formVals.checkup_date)}" ${isBookOnly ? '' : `max="${todayISO()}"`} required></div>
                            <div class="form-group"><label class="form-label" for="next_visit_date">Next Visit Date</label><input type="date" class="form-control" id="next_visit_date" name="next_visit_date" value="${esc(formVals.next_visit_date || '')}"></div>
                        </div>
                        ${!isBookOnly ? `
                        <div class="form-grid">
                            <div class="form-group"><label class="form-label" for="blood_pressure">Blood Pressure (mmHg) <span class="required-star">*</span></label><input type="text" class="form-control mono" id="blood_pressure" name="blood_pressure" value="${esc(formVals.blood_pressure || '')}" placeholder="120/80" required></div>
                            <div class="form-group"><label class="form-label" for="weight_kg">Weight (kg) <span class="required-star">*</span></label><input type="number" step="0.1" min="0.5" max="350" class="form-control" id="weight_kg" name="weight_kg" value="${esc(formVals.weight_kg ?? '')}" placeholder="68.5" required></div>
                        </div>
                        <div class="form-group"><label class="form-label" for="diagnosis">Diagnosis &amp; Clinical Notes <span class="required-star">*</span></label><textarea class="form-control" id="diagnosis" name="diagnosis" required>${esc(formVals.diagnosis || '')}</textarea></div>` : ''}
                        <button type="submit" class="btn btn-primary btn-block">${isBookOnly ? 'Book Checkup Appointment' : (editChk ? 'Save Vitals & Diagnosis' : 'Save Checkup & Vitals')}</button>
                    </form>
                </div>
            </section>` : ''}

            <section class="card">
                <div class="card-header"><div><h2 class="card-title">Checkups Ledger (${sortedCheckups.length})</h2><p class="card-subtitle">Booked &amp; completed clinical encounters with patient intake summary</p></div></div>
                <div class="card-body" style="padding:0;">
                    <div class="table-responsive"><table class="table">
                        <thead><tr><th>Checkup</th><th>Patient</th><th>Doctor</th><th>Vitals</th><th>Diagnosis</th><th>Follow-Up</th><th>Actions</th></tr></thead>
                        <tbody>
                        ${sortedCheckups.map((c) => {
                            const pt = findPatient(c.patient_id);
                            const doc = findDoctor(c.doctor_id);
                            const isPending = !c.blood_pressure || !c.diagnosis;
                            const testCount = state.db.test_results.filter((tr) => tr.checkup_id === c.checkup_id).length;
                            return `<tr>
                                <td><span class="mono"><strong>#${c.checkup_id}</strong></span><br><small style="color:var(--text-subtle);">${formatDate(c.checkup_date)}</small></td>
                                <td><strong>${esc(pt ? pt.name : c.patient_id)}</strong><div class="mono" style="font-size:.76rem;color:var(--text-subtle);">${esc(c.patient_id)} &middot; ${pt ? computeAge(pt.date_of_birth) : '—'} yrs</div>${pt && pt.intake_notes ? `<div style="font-size:.75rem;color:var(--accent);margin-top:.2rem;">Intake: ${esc(pt.intake_notes.slice(0, 52))}${pt.intake_notes.length > 52 ? '...' : ''}</div>` : ''}</td>
                                <td>${esc(doc ? doc.name : c.doctor_id)}<div style="font-size:.77rem;color:var(--text-subtle);">${esc(doc ? doc.specialization : '')}</div></td>
                                <td>${c.blood_pressure ? `<span class="mono">${esc(c.blood_pressure)}</span> mmHg<br><small>${esc(c.weight_kg)} kg</small>` : '<span class="badge badge-upcoming">Awaiting Vitals</span>'}</td>
                                <td style="max-width:250px;">${c.diagnosis ? esc(c.diagnosis) : '<span style="color:var(--text-subtle);font-style:italic;">Booked — pending doctor consultation</span>'}</td>
                                <td>${c.next_visit_date ? `<span class="badge ${c.next_visit_date >= todayISO() ? 'badge-upcoming' : 'badge-neutral'}">${formatDate(c.next_visit_date)}</span>` : '<span style="color:var(--text-subtle);">—</span>'}</td>
                                <td>
                                    <div class="actions-row" style="gap:.35rem;">
                                        <button type="button" class="btn btn-outline btn-sm" data-open-history="${esc(c.patient_id)}">History</button>
                                        ${canClinical ? `<button type="button" class="btn ${isPending ? 'btn-primary' : 'btn-outline'} btn-sm" data-edit-checkup="${c.checkup_id}">${isPending ? 'Record Vitals' : 'Edit'}</button>` : ''}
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
        const checkupsSorted = [...state.db.checkups].sort((a, b) => b.checkup_date.localeCompare(a.checkup_date) || b.checkup_id - a.checkup_id);
        const list = [...state.db.test_results]
            .filter((r) => !state.testFilterCheckupId || r.checkup_id === state.testFilterCheckupId)
            .sort((a, b) => b.result_id - a.result_id);

        return `
        ${canManage ? `
        <section class="card">
            <div class="card-header"><div><h2 class="card-title">Add Lab / Test Results</h2><p class="card-subtitle">Link one or more test measurements to a Checkup ID</p></div><button type="button" class="btn btn-outline btn-sm" id="addTestRowBtn">+ Add Another Test Row</button></div>
            <div class="card-body">
                <form id="testResultForm" novalidate>
                    <div class="form-group">
                        <label class="form-label" for="tr_checkup_id">Linked Checkup Record <span class="required-star">*</span></label>
                        <select class="form-control" id="tr_checkup_id" name="checkup_id" required>
                            <option value="">-- Select Checkup --</option>
                            ${checkupsSorted.map((c) => {
                                const pt = findPatient(c.patient_id);
                                const doc = findDoctor(c.doctor_id);
                                return `<option value="${c.checkup_id}" ${state.preselectCheckupId === c.checkup_id ? 'selected' : ''}>#${c.checkup_id} &mdash; ${esc(pt ? pt.name : c.patient_id)} (${esc(c.patient_id)}) &middot; ${formatDate(c.checkup_date)} &middot; ${esc(doc ? doc.name : c.doctor_id)}</option>`;
                            }).join('')}
                        </select>
                    </div>
                    <div id="testRowsContainer">
                        <div class="test-row">
                            <div class="form-group" style="margin-bottom:0;"><label class="form-label">Test Name <span class="required-star">*</span></label><input type="text" class="form-control" name="test_name[]" placeholder="Hemoglobin" required></div>
                            <div class="form-group" style="margin-bottom:0;"><label class="form-label">Result Value <span class="required-star">*</span></label><input type="text" class="form-control mono" name="result_value[]" placeholder="13.8" required></div>
                            <div class="form-group" style="margin-bottom:0;"><label class="form-label">Unit <span class="required-star">*</span></label><input type="text" class="form-control" name="unit[]" placeholder="g/dL" required></div>
                            <div style="padding-top:1.75rem;"><button type="button" class="btn btn-danger btn-sm remove-test-row" disabled>Remove</button></div>
                        </div>
                    </div>
                    <div class="actions-row" style="justify-content:space-between;margin-top:.75rem;">
                        <div style="font-size:.82rem;color:var(--text-subtle);">Common: <em>Fasting Blood Glucose (mg/dL), HbA1c (%), Hemoglobin (g/dL), Total Cholesterol (mg/dL), TSH (mIU/L)</em></div>
                        <button type="submit" class="btn btn-primary">Save Lab Test Results</button>
                    </div>
                </form>
            </div>
        </section>` : ''}

        <section class="card">
            <div class="card-header">
                <div><h2 class="card-title">Recorded Lab Results (${list.length}) ${state.testFilterCheckupId ? `for Checkup #${state.testFilterCheckupId}` : ''}</h2></div>
                ${state.testFilterCheckupId ? `<button type="button" class="btn btn-outline btn-sm" id="clearTestFilter">Show All Checkups</button>` : ''}
            </div>
            <div class="card-body" style="padding:0;">
                ${list.length === 0 ? '<div class="empty-state">No lab test results recorded yet.</div>' : `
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
                            <td><div class="actions-row" style="gap:.35rem;">${pt ? `<button type="button" class="btn btn-outline btn-sm" data-open-history="${esc(pt.patient_id)}">Patient History</button>` : ''}${canManage ? `<button type="button" class="btn btn-danger btn-sm" data-delete-result="${r.result_id}">Delete</button>` : ''}</div></td>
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
            if (!selectedPatientId && q && matches.length === 1) selectedPatientId = matches[0].patient_id;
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
            <div class="card-header"><div><h2 class="card-title">Search Patient Records</h2><p class="card-subtitle">Enter Patient Name or Patient ID</p></div></div>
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
            <div class="card-body" style="padding:0;"><div class="table-responsive"><table class="table">
                <thead><tr><th>Patient ID</th><th>Name</th><th>Age / Gender</th><th>Phone</th><th>Visits</th><th>Action</th></tr></thead>
                <tbody>${matches.map((mp) => {
                    const cnt = state.db.checkups.filter((c) => c.patient_id === mp.patient_id).length;
                    return `<tr><td class="mono"><strong>${esc(mp.patient_id)}</strong></td><td><strong>${esc(mp.name)}</strong></td><td>${computeAge(mp.date_of_birth)} yrs &middot; ${esc(mp.gender)}</td><td class="mono">${esc(mp.phone)}</td><td>${cnt}</td><td><button type="button" class="btn btn-primary btn-sm" data-open-history="${esc(mp.patient_id)}">View Timeline</button></td></tr>`;
                }).join('')}</tbody>
            </table></div></div>
        </section>` : `<div class="alert alert-warning"><span>No patients found matching "${esc(state.historyQuery)}".</span></div>`) : ''}

        ${selectedPatient ? `
        <div class="print-only" style="margin-bottom:1rem;border-bottom:2px solid #0f766e;padding-bottom:.5rem;">
            <div style="display:flex;justify-content:space-between;align-items:baseline;"><strong style="font-size:1.2rem;color:#0f766e;">MediCare EHR — Clinical Checkup History Report</strong><span style="font-size:.85rem;color:#475569;">Printed: ${new Date().toLocaleString()}</span></div>
        </div>
        <div class="patient-summary-banner">
            <div>
                <h2>${esc(selectedPatient.name)}</h2>
                <div class="patient-meta-pills">
                    <span class="meta-pill mono">ID: ${esc(selectedPatient.patient_id)}</span>
                    ${selectedPatient.username ? `<span class="meta-pill mono">Login: @${esc(selectedPatient.username)}</span>` : ''}
                    <span class="meta-pill">DOB: ${formatDate(selectedPatient.date_of_birth)} (${computeAge(selectedPatient.date_of_birth)} yrs)</span>
                    <span class="meta-pill">${esc(selectedPatient.gender)}</span>
                    <span class="meta-pill">Phone: ${esc(selectedPatient.phone)}</span>
                    <span class="meta-pill">Total Visits: ${visits.length}</span>
                </div>
            </div>
            <div class="actions-row no-print">
                <button type="button" class="btn btn-outline" id="toggleHistoryOrder" style="background:rgba(255,255,255,.15);color:#fff;border-color:rgba(255,255,255,.35);">${state.historyOrder === 'asc' ? 'Sort: Latest First' : 'Sort: Chronological'}</button>
                ${isPatientRole ? `<button type="button" class="btn btn-outline" data-nav="patient_profile" style="background:rgba(255,255,255,.15);color:#fff;border-color:rgba(255,255,255,.35);">Update Intake Notes</button>` : ((hasPermission('checkups_manage') || hasPermission('checkups_book')) ? `<button type="button" class="btn btn-outline" data-log-checkup-for="${esc(selectedPatient.patient_id)}" style="background:rgba(255,255,255,.15);color:#fff;border-color:rgba(255,255,255,.35);">${hasPermission('checkups_manage') ? '+ Log Checkup' : '+ Book Checkup'}</button>` : '')}
                <button type="button" class="btn btn-outline" onclick="window.print()" style="background:#fff;color:var(--primary-dark);border:none;">Print Report</button>
            </div>
        </div>
        <div class="card">
            <div class="card-header">
                <div><h2 class="card-title">Patient-Entered Intake &amp; Contact Details</h2><p class="card-subtitle">Entered/updated by the patient or verified at front desk (visible to care team without patient password)</p></div>
                ${isPatientRole ? `<button type="button" class="btn btn-outline btn-sm no-print" data-nav="patient_profile">Edit My Intake Details</button>` : (hasPermission('patients_manage') ? `<button type="button" class="btn btn-outline btn-sm no-print" data-edit-and-go="${esc(selectedPatient.patient_id)}">Verify Registration</button>` : '')}
            </div>
            <div class="card-body">${selectedPatient.intake_notes ? esc(selectedPatient.intake_notes) : '<span style="color:var(--text-subtle);font-style:italic;">No self-entered intake notes recorded yet.</span>'}</div>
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
                    <div class="vital-box"><div class="vital-label">Blood Pressure</div><div class="vital-value mono">${visit.blood_pressure ? esc(visit.blood_pressure) + ' mmHg' : 'Pending'}</div></div>
                    <div class="vital-box"><div class="vital-label">Weight</div><div class="vital-value">${visit.weight_kg !== null && visit.weight_kg !== '' ? esc(visit.weight_kg) + ' kg' : 'Pending'}</div></div>
                    <div class="vital-box"><div class="vital-label">Lab Tests Attached</div><div class="vital-value">${tests.length}</div></div>
                </div>
                <div style="margin-bottom:1rem;">
                    <div style="font-size:.78rem;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--text-subtle);margin-bottom:.25rem;">Clinical Diagnosis &amp; Notes</div>
                    <div style="background:var(--surface-muted);border:1px solid var(--border);border-radius:var(--radius-sm);padding:.75rem .9rem;">${visit.diagnosis ? esc(visit.diagnosis) : '<span style="color:var(--text-subtle);font-style:italic;">Checkup booked — awaiting doctor vitals and clinical diagnosis.</span>'}</div>
                </div>
                <div>
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.45rem;">
                        <span style="font-size:.78rem;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--text-subtle);">Attached Lab / Test Results</span>
                        <div class="actions-row no-print" style="gap:.4rem;">
                            ${hasPermission('checkups_manage') ? `<button type="button" class="btn btn-outline btn-sm" data-edit-checkup="${visit.checkup_id}">${visit.diagnosis ? 'Edit Vitals' : 'Record Vitals'}</button>` : ''}
                            ${hasPermission('tests_manage') ? `<button type="button" class="btn btn-secondary btn-sm" data-add-test-for="${visit.checkup_id}">+ Add Lab Result</button>` : ''}
                        </div>
                    </div>
                    ${tests.length === 0 ? '<div style="font-size:.86rem;color:var(--text-subtle);font-style:italic;">No lab test results attached to this checkup.</div>' : `
                    <div class="table-responsive"><table class="table">
                        <thead><tr><th>Result ID</th><th>Test Name</th><th>Result Value</th><th>Unit</th></tr></thead>
                        <tbody>${tests.map((tr) => `<tr><td class="mono">#${tr.result_id}</td><td><strong>${esc(tr.test_name)}</strong></td><td class="mono"><strong>${esc(tr.result_value)}</strong></td><td>${esc(tr.unit)}</td></tr>`).join('')}</tbody>
                    </table></div>`}
                </div>
            </article>`;
        }).join('')}` : ''}
        `;
    }

    function renderDoctors() {
        const canManage = hasPermission('doctors_manage');
        return `
        <div class="${canManage ? 'grid-sidebar-form' : ''}">
            ${canManage ? `
            <section class="card">
                <div class="card-header"><div><h2 class="card-title">Add Doctor</h2><p class="card-subtitle">Admin-only physician registration</p></div></div>
                <div class="card-body">
                    <form id="doctorForm" novalidate>
                        <div class="form-group"><label class="form-label" for="doctor_id">Doctor ID <span class="required-star">*</span></label><input type="text" class="form-control mono" id="doctor_id" name="doctor_id" value="${esc(suggestNextDoctorId())}" required></div>
                        <div class="form-group"><label class="form-label" for="doc_name">Full Name <span class="required-star">*</span></label><input type="text" class="form-control" id="doc_name" name="name" placeholder="Dr. Siddharth Verma" required></div>
                        <div class="form-group"><label class="form-label" for="specialization">Specialization <span class="required-star">*</span></label><input type="text" class="form-control" id="specialization" name="specialization" placeholder="Orthopedics" required></div>
                        <div class="form-group"><label class="form-label" for="email">Email Address <span class="required-star">*</span></label><input type="email" class="form-control" id="email" name="email" placeholder="doctor@medicare-clinic.local" required></div>
                        <button type="submit" class="btn btn-primary btn-block">Add Doctor</button>
                    </form>
                </div>
            </section>` : ''}
            <section class="card">
                <div class="card-header"><div><h2 class="card-title">Registered Doctors (${state.db.doctors.length})</h2><p class="card-subtitle">Normalized physician directory</p></div></div>
                <div class="card-body" style="padding:0;"><div class="table-responsive"><table class="table">
                    <thead><tr><th>Doctor ID</th><th>Name</th><th>Specialization</th><th>Email</th><th>Checkups</th>${canManage ? '<th>Actions</th>' : ''}</tr></thead>
                    <tbody>${state.db.doctors.map((d) => {
                        const cnt = state.db.checkups.filter((c) => c.doctor_id === d.doctor_id).length;
                        return `<tr><td class="mono"><strong>${esc(d.doctor_id)}</strong></td><td><strong>${esc(d.name)}</strong></td><td><span class="badge badge-doctor">${esc(d.specialization)}</span></td><td class="mono">${esc(d.email)}</td><td>${cnt}</td>${canManage ? `<td>${cnt === 0 ? `<button type="button" class="btn btn-danger btn-sm" data-delete-doctor="${esc(d.doctor_id)}">Delete</button>` : '<span style="font-size:.78rem;color:var(--text-subtle);">In use</span>'}</td>` : ''}</tr>`;
                    }).join('')}</tbody>
                </table></div></div>
            </section>
        </div>`;
    }

    function renderAppShell() {
        document.body.className = '';
        const role = state.user.role;
        const pageMeta = {
            dashboard: { title: 'Dashboard', sub: `Clinical overview and quick actions for ${role}` },
            patient_profile: { title: 'My Profile & Intake Details', sub: 'Update your phone and intake notes shared with your care team' },
            patients: { title: hasPermission('patients_manage') ? 'Patients & Registration' : 'Patient Directory', sub: 'Registered patients, dynamic age & self-entered intake notes' },
            checkups: { title: hasPermission('checkups_manage') ? 'Checkup & Vitals Entry' : (hasPermission('checkups_book') ? 'Book & View Checkups' : 'Checkup Records'), sub: 'Booked checkups, vitals, diagnosis, and follow-up dates' },
            test_results: { title: hasPermission('tests_manage') ? 'Lab & Test Results Entry' : 'Lab Test Results', sub: 'Attach diagnostic test results to a recorded checkup' },
            history: { title: role === 'Patient' ? 'My Checkup History' : 'Search & Visit History', sub: 'Chronological visits, intake notes, vitals, diagnosis & print report' },
            doctors: { title: hasPermission('doctors_manage') ? 'Doctors & Staff Management' : 'Doctors Directory', sub: 'Registered physicians and clinical specializations' }
        };
        const meta = pageMeta[state.page] || pageMeta.dashboard;

        let bodyHtml = '';
        if (state.page === 'dashboard') bodyHtml = renderDashboard();
        else if (state.page === 'patient_profile' && hasPermission('patient_portal')) bodyHtml = renderPatientProfile();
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
                    ${hasPermission('checkups_view') ? `<a href="#" class="nav-link ${state.page === 'checkups' ? 'active' : ''}" data-nav="checkups"><span>${hasPermission('checkups_manage') ? 'Checkup & Vitals Entry' : (hasPermission('checkups_book') ? 'Book & View Checkups' : 'Checkup Records')}</span></a>` : ''}
                    ${hasPermission('tests_view') ? `<a href="#" class="nav-link ${state.page === 'test_results' ? 'active' : ''}" data-nav="test_results"><span>${hasPermission('tests_manage') ? 'Lab & Test Results' : 'Lab Results View'}</span></a>` : ''}
                    ${hasPermission('patient_portal') ? `<div class="nav-section-label">My Health Portal</div><a href="#" class="nav-link ${state.page === 'patient_profile' ? 'active' : ''}" data-nav="patient_profile"><span>My Profile &amp; Intake</span></a>` : ''}
                    ${(hasPermission('history_view_all') || hasPermission('history_view_own')) ? `<a href="#" class="nav-link ${state.page === 'history' ? 'active' : ''}" data-nav="history"><span>${role === 'Patient' ? 'My Checkup History' : 'Search & Visit History'}</span></a>` : ''}
                    ${hasPermission('doctors_view') ? `<div class="nav-section-label">Administration</div><a href="#" class="nav-link ${state.page === 'doctors' ? 'active' : ''}" data-nav="doctors"><span>${hasPermission('doctors_manage') ? 'Doctors & Staff' : 'Doctors Directory'}</span></a>` : ''}
                </nav>
                <div class="sidebar-footer">
                    <div class="user-card">
                        <div class="user-avatar">${esc(state.user.full_name.charAt(0).toUpperCase())}</div>
                        <div class="user-meta"><div class="user-name">${esc(state.user.full_name)}</div><span class="badge ${roleBadgeClass(role)}">${esc(role)}</span></div>
                    </div>
                    <button type="button" class="btn btn-outline btn-sm btn-block" id="logoutBtn" style="margin-bottom:.45rem;">Sign Out / Switch Role</button>
                    <button type="button" class="btn btn-outline btn-sm btn-block" id="resetDemoBtn" style="font-size:.76rem;opacity:.85;">Reset Seed Data</button>
                </div>
            </aside>
            <div class="sidebar-backdrop" id="sidebarBackdrop"></div>
            <div class="main-wrapper">
                <header class="topbar no-print">
                    <div class="topbar-left">
                        <button type="button" class="menu-toggle" id="menuToggle" aria-label="Toggle menu"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg></button>
                        <div><h1 class="page-heading">${esc(meta.title)}</h1><p class="page-subheading">${esc(meta.sub)}</p></div>
                    </div>
                    <div class="topbar-right"><span class="role-pill badge ${roleBadgeClass(role)}">Role: ${esc(role)}</span><span class="project-tag">SEPM AAT-2 &middot; 1MJ24CD044</span></div>
                </header>
                <main class="main-content">${flashHtml}${bodyHtml}</main>
                <footer class="app-footer no-print"><span>Health Checkup Record Management System &mdash; SEPM AAT-2 (USN: 1MJ24CD044)</span><span>Vercel Interactive Demo (PHP + MySQL source in GitHub)</span></footer>
            </div>
        </div>`;
    }

    // =========================================================================
    // Event Binding
    // =========================================================================
    function bindEvents() {
        const app = document.getElementById('app');

        if (!state.user) {
            if (state.authView === 'register') {
                const backLink = document.getElementById('backToLoginLink');
                if (backLink) backLink.addEventListener('click', (e) => { e.preventDefault(); state.authView = 'login'; state.flash = null; render(); });

                const dobInp = document.getElementById('date_of_birth');
                const ageBox = document.getElementById('age_preview');
                if (dobInp && ageBox) {
                    const refreshRegAge = () => {
                        const a = computeAge(dobInp.value);
                        if (a === null) ageBox.textContent = 'Select a Date of Birth to preview age';
                        else if (a < 0) ageBox.textContent = 'Invalid: Date of birth cannot be in the future';
                        else if (a > 125) ageBox.textContent = 'Invalid: Age exceeds realistic limit (125 yrs)';
                        else ageBox.textContent = `Calculated Age: ${a} year${a === 1 ? '' : 's'}`;
                    };
                    dobInp.addEventListener('input', refreshRegAge);
                    dobInp.addEventListener('change', refreshRegAge);
                }

                const regForm = document.getElementById('patientRegisterForm');
                if (regForm) {
                    attachLiveClear(regForm);
                    regForm.addEventListener('submit', (e) => {
                        e.preventDefault();
                        let valid = true;
                        const uInp = regForm.querySelector('[name="username"]');
                        const pInp = regForm.querySelector('[name="password"]');
                        const cpInp = regForm.querySelector('[name="confirm_password"]');
                        const nInp = regForm.querySelector('[name="name"]');
                        const dInp = regForm.querySelector('[name="date_of_birth"]');
                        const gInp = regForm.querySelector('[name="gender"]');
                        const phInp = regForm.querySelector('[name="phone"]');
                        const inInp = regForm.querySelector('[name="intake_notes"]');

                        const uname = uInp.value.trim().toLowerCase();
                        const pass = pInp.value;
                        const cpass = cpInp.value;
                        const name = nInp.value.trim();
                        const dob = dInp.value;
                        const gender = gInp.value;
                        const phone = phInp.value.trim();
                        const intake = inInp.value.trim();

                        if (!/^[a-z0-9._-]{3,30}$/.test(uname)) { showFieldError(uInp, 'Username must be 3–30 characters (letters, numbers, ., _, -).'); valid = false; }
                        else if (isUsernameTaken(uname, null)) { showFieldError(uInp, `Username "${uname}" is already taken.`); valid = false; }
                        if (pass.length < 6) { showFieldError(pInp, 'Password must be at least 6 characters.'); valid = false; }
                        if (cpass !== pass) { showFieldError(cpInp, 'Passwords do not match.'); valid = false; }
                        if (name.length < 2 || name.length > 100 || !/^[A-Za-z][A-Za-z\s.'-]{1,99}$/.test(name)) { showFieldError(nInp, 'Enter a valid full name (letters and spaces only).'); valid = false; }
                        const age = computeAge(dob);
                        if (age === null || age < 0 || age > 125) { showFieldError(dInp, 'Enter a valid date of birth (age 0–125).'); valid = false; }
                        if (!['Male', 'Female', 'Other'].includes(gender)) { showFieldError(gInp, 'Please select a gender.'); valid = false; }
                        const digits = phone.replace(/[\s\-+()]/g, '');
                        if (!/^\d{10,15}$/.test(digits)) { showFieldError(phInp, 'Enter a valid phone number (10–15 digits).'); valid = false; }
                        else if (state.db.patients.some((p) => p.phone.replace(/[\s\-+()]/g, '') === digits)) { showFieldError(phInp, 'Phone number is already registered.'); valid = false; }
                        if (!valid) return;

                        const pid = suggestNextPatientId();
                        state.db.patients.push({ patient_id: pid, name, date_of_birth: dob, gender, phone, username: uname, password: pass, intake_notes: intake });
                        saveDB(state.db);
                        state.user = { user_id: 0, username: uname, full_name: name, role: 'Patient', linked_doctor_id: null, linked_patient_id: pid };
                        saveUser(state.user);
                        state.authView = 'login';
                        state.page = 'patient_profile';
                        setFlash('success', `Welcome, ${name}! Your patient account (${pid}) is active.`);
                        render();
                    });
                }
                return;
            }

            const goReg1 = document.getElementById('goRegisterBtn');
            const goReg2 = document.getElementById('goRegisterBtn2');
            [goReg1, goReg2].forEach((b) => { if (b) b.addEventListener('click', () => { state.authView = 'register'; state.flash = null; render(); }); });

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

                    let authUser = null;
                    if (rVal !== 'Patient') {
                        const staff = STAFF_ACCOUNTS.find((a) => a.username === uVal && a.password === pVal);
                        if (staff) {
                            if (rVal && staff.role !== rVal) { setFlash('error', `Selected role (${rVal}) does not match (${staff.role}).`); render(); return; }
                            authUser = staff;
                        }
                    }
                    if (!authUser && (!rVal || rVal === 'Patient')) {
                        const pt = state.db.patients.find((p) => p.username === uVal && p.password === pVal);
                        if (pt) authUser = { user_id: 0, username: pt.username, full_name: pt.name, role: 'Patient', linked_doctor_id: null, linked_patient_id: pt.patient_id };
                    }
                    if (!authUser) { setFlash('error', 'Invalid username or password.'); render(); return; }

                    state.user = authUser;
                    saveUser(authUser);
                    state.page = 'dashboard';
                    setFlash('success', `Signed in as ${authUser.full_name} (${authUser.role}).`);
                    render();
                });
            }

            app.querySelectorAll('[data-demo-user]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const uname = btn.getAttribute('data-demo-user');
                    let authUser = STAFF_ACCOUNTS.find((a) => a.username === uname);
                    if (!authUser) {
                        const pt = state.db.patients.find((p) => p.username === uname);
                        if (pt) authUser = { user_id: 0, username: pt.username, full_name: pt.name, role: 'Patient', linked_doctor_id: null, linked_patient_id: pt.patient_id };
                    }
                    if (authUser) {
                        state.user = authUser;
                        saveUser(authUser);
                        state.page = 'dashboard';
                        setFlash('success', `Signed in as ${authUser.full_name} (${authUser.role}).`);
                        render();
                    }
                });
            });
            return;
        }

        const sidebar = document.getElementById('sidebar');
        const backdrop = document.getElementById('sidebarBackdrop');
        const menuToggle = document.getElementById('menuToggle');
        if (menuToggle && sidebar) menuToggle.addEventListener('click', () => { sidebar.classList.toggle('open'); if (backdrop) backdrop.classList.toggle('open'); });
        if (backdrop) backdrop.addEventListener('click', () => { sidebar.classList.remove('open'); backdrop.classList.remove('open'); });

        const dismissFlash = document.getElementById('dismissFlash');
        if (dismissFlash) dismissFlash.addEventListener('click', () => { state.flash = null; render(); });

        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) logoutBtn.addEventListener('click', () => { state.user = null; saveUser(null); state.authView = 'login'; state.editPatientId = null; state.editCheckupId = null; state.historyPatientId = ''; setFlash('info', 'Signed out.'); render(); });

        const resetDemoBtn = document.getElementById('resetDemoBtn');
        if (resetDemoBtn) resetDemoBtn.addEventListener('click', () => { state.db = createSeedData(); saveDB(state.db); setFlash('success', 'Demo dataset reset to initial seed records.'); render(); });

        app.querySelectorAll('[data-nav]').forEach((el) => {
            el.addEventListener('click', (e) => { e.preventDefault(); state.flash = null; state.editPatientId = null; state.editCheckupId = null; navigate(el.getAttribute('data-nav')); });
        });
        app.querySelectorAll('[data-open-history]').forEach((el) => {
            el.addEventListener('click', (e) => { e.preventDefault(); state.flash = null; navigate('history', { historyPatientId: el.getAttribute('data-open-history') }); });
        });
        app.querySelectorAll('[data-edit-and-go]').forEach((btn) => {
            btn.addEventListener('click', () => navigate('patients', { editPatientId: btn.getAttribute('data-edit-and-go') }));
        });

        // Patient Self-Service Intake Form
        const intakeForm = document.getElementById('patientIntakeForm');
        if (intakeForm) {
            attachLiveClear(intakeForm);
            intakeForm.addEventListener('submit', (e) => {
                e.preventDefault();
                let valid = true;
                const phInp = intakeForm.querySelector('[name="phone"]');
                const inInp = intakeForm.querySelector('[name="intake_notes"]');
                const npInp = intakeForm.querySelector('[name="new_password"]');
                const cpInp = intakeForm.querySelector('[name="confirm_password"]');

                const phone = phInp.value.trim();
                const digits = phone.replace(/[\s\-+()]/g, '');
                if (!/^\d{10,15}$/.test(digits)) { showFieldError(phInp, 'Enter a valid phone number (10–15 digits).'); valid = false; }
                else if (state.db.patients.some((p) => p.patient_id !== state.user.linked_patient_id && p.phone.replace(/[\s\-+()]/g, '') === digits)) { showFieldError(phInp, 'Phone number is already registered to another patient.'); valid = false; }
                if (npInp.value.length > 0) {
                    if (npInp.value.length < 6) { showFieldError(npInp, 'New password must be at least 6 characters.'); valid = false; }
                    if (cpInp.value !== npInp.value) { showFieldError(cpInp, 'Passwords do not match.'); valid = false; }
                }
                if (!valid) return;

                const pt = findPatient(state.user.linked_patient_id);
                if (pt) {
                    pt.phone = phone;
                    pt.intake_notes = inInp.value.trim();
                    if (npInp.value.length >= 6) pt.password = npInp.value;
                    saveDB(state.db);
                    setFlash('success', 'Your personal and intake details have been updated and shared with the care team.');
                    render();
                }
            });
        }

        // Staff Patient Registration & Edit
        const dobInput = document.getElementById('date_of_birth');
        const agePreview = document.getElementById('age_preview');
        if (dobInput && agePreview) {
            const refreshAge = () => {
                const age = computeAge(dobInput.value);
                if (age === null) agePreview.textContent = 'Select a Date of Birth to preview age';
                else if (age < 0) agePreview.textContent = 'Invalid: Date of birth cannot be in the future';
                else if (age > 125) agePreview.textContent = 'Invalid: Age exceeds realistic limit (125 yrs)';
                else agePreview.textContent = `Calculated Age: ${age} year${age === 1 ? '' : 's'}`;
            };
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
                const uInp = patientForm.querySelector('[name="username"]');
                const pInp = patientForm.querySelector('[name="password"]');
                const inInp = patientForm.querySelector('[name="intake_notes"]');

                const pid = pidInp.value.trim().toUpperCase();
                const name = nameInp.value.trim();
                const dob = dobInp.value;
                const gender = genderInp.value;
                const phone = phoneInp.value.trim();
                const uname = uInp.value.trim().toLowerCase();
                const pass = pInp.value;
                const intake = inInp.value.trim();

                if (mode === 'create' && !/^[A-Za-z0-9\-]{3,20}$/.test(pid)) { showFieldError(pidInp, 'Patient ID must be 3–20 characters.'); valid = false; }
                else if (mode === 'create' && findPatient(pid)) { showFieldError(pidInp, `Patient ID "${pid}" already exists.`); valid = false; }
                if (name.length < 2 || name.length > 100 || !/^[A-Za-z][A-Za-z\s.'-]{1,99}$/.test(name)) { showFieldError(nameInp, 'Enter a valid full name (letters and spaces only).'); valid = false; }
                const age = computeAge(dob);
                if (age === null || age < 0 || age > 125) { showFieldError(dobInp, 'Enter a valid date of birth (age 0–125).'); valid = false; }
                if (!['Male', 'Female', 'Other'].includes(gender)) { showFieldError(genderInp, 'Please select a gender.'); valid = false; }
                const digits = phone.replace(/[\s\-+()]/g, '');
                if (!/^\d{10,15}$/.test(digits)) { showFieldError(phoneInp, 'Enter a valid phone number (10–15 digits).'); valid = false; }
                else if (state.db.patients.some((p) => (mode !== 'update' || p.patient_id !== pid) && p.phone.replace(/[\s\-+()]/g, '') === digits)) { showFieldError(phoneInp, 'Phone number is already registered.'); valid = false; }

                if (uname) {
                    if (!/^[a-z0-9._-]{3,30}$/.test(uname)) { showFieldError(uInp, 'Username must be 3–30 characters.'); valid = false; }
                    else if (isUsernameTaken(uname, mode === 'update' ? pid : null)) { showFieldError(uInp, `Username "${uname}" is already taken.`); valid = false; }
                    if (mode === 'create' && pass.length < 6) { showFieldError(pInp, 'Password must be at least 6 characters.'); valid = false; }
                }
                if (pass.length > 0 && pass.length < 6) { showFieldError(pInp, 'Password must be at least 6 characters.'); valid = false; }
                if (pass.length > 0 && !uname) { showFieldError(uInp, 'Enter a username if setting a password.'); valid = false; }
                if (!valid) return;

                if (mode === 'create') {
                    state.db.patients.push({ patient_id: pid, name, date_of_birth: dob, gender, phone, username: uname || null, password: pass || null, intake_notes: intake });
                    state.registeredBanner = { patient_id: pid, name, age, username: uname };
                } else {
                    const ex = findPatient(pid);
                    if (ex) {
                        ex.name = name; ex.date_of_birth = dob; ex.gender = gender; ex.phone = phone;
                        ex.username = uname || null; ex.intake_notes = intake;
                        if (pass) ex.password = pass;
                        setFlash('success', `Verified & updated patient "${name}" (${pid}).`);
                    }
                    state.editPatientId = null;
                }
                saveDB(state.db);
                render();
            });
        }

        const cancelEditPt = document.getElementById('cancelEditPatient');
        if (cancelEditPt) cancelEditPt.addEventListener('click', () => { state.editPatientId = null; render(); });
        app.querySelectorAll('[data-edit-patient]').forEach((btn) => btn.addEventListener('click', () => { state.editPatientId = btn.getAttribute('data-edit-patient'); render(); }));
        app.querySelectorAll('[data-delete-patient]').forEach((btn) => btn.addEventListener('click', () => {
            const pid = btn.getAttribute('data-delete-patient');
            if (confirm(`Delete patient ${pid}?`)) { state.db.patients = state.db.patients.filter((p) => p.patient_id !== pid); saveDB(state.db); setFlash('success', `Patient ${pid} removed.`); render(); }
        }));

        const patientFilterInput = document.getElementById('patientFilterInput');
        if (patientFilterInput) {
            patientFilterInput.addEventListener('input', () => {
                const term = patientFilterInput.value.trim().toLowerCase();
                app.querySelectorAll('[data-patient-row]').forEach((row) => { row.style.display = (!term || (row.getAttribute('data-search') || '').includes(term)) ? '' : 'none'; });
            });
        }
        const patientFilterForm = document.getElementById('patientFilterForm');
        if (patientFilterForm) patientFilterForm.addEventListener('submit', (e) => { e.preventDefault(); state.patientFilter = patientFilterInput.value; render(); });
        const resetPatientFilter = document.getElementById('resetPatientFilter');
        if (resetPatientFilter) resetPatientFilter.addEventListener('click', () => { state.patientFilter = ''; render(); });

        // Checkups Form + Live Intake Preview
        const checkupForm = document.getElementById('checkupForm');
        const intakePreviewBox = document.getElementById('patientIntakePreviewBox');
        const intakePreviewText = document.getElementById('patientIntakePreviewText');
        if (checkupForm && intakePreviewBox && intakePreviewText) {
            const ptSel = checkupForm.querySelector('[name="patient_id"]');
            const updatePreview = () => {
                const opt = ptSel.options[ptSel.selectedIndex];
                if (!opt || !opt.value) { intakePreviewBox.style.display = 'none'; return; }
                const intake = opt.getAttribute('data-intake') || '';
                const phone = opt.getAttribute('data-phone') || '';
                intakePreviewBox.style.display = 'block';
                intakePreviewText.textContent = intake ? `${intake} (Phone: ${phone})` : `No self-entered intake notes on file yet. (Phone: ${phone})`;
            };
            ptSel.addEventListener('change', updatePreview);
            updatePreview();
        }

        if (checkupForm) {
            attachLiveClear(checkupForm);
            checkupForm.addEventListener('submit', (e) => {
                e.preventDefault();
                let valid = true;
                const isBookOnly = checkupForm.getAttribute('data-mode') === 'book';
                const cid = parseInt(checkupForm.querySelector('[name="checkup_id"]').value, 10) || 0;
                const ptSel = checkupForm.querySelector('[name="patient_id"]');
                const docSel = checkupForm.querySelector('[name="doctor_id"]');
                const cDateInp = checkupForm.querySelector('[name="checkup_date"]');
                const nvInp = checkupForm.querySelector('[name="next_visit_date"]');

                if (!ptSel.value) { showFieldError(ptSel, 'Please select a patient.'); valid = false; }
                if (!docSel.value) { showFieldError(docSel, 'Please select a doctor.'); valid = false; }
                if (!cDateInp.value || (!isBookOnly && cDateInp.value > todayISO())) { showFieldError(cDateInp, 'Enter a valid checkup date.'); valid = false; }
                if (nvInp.value && cDateInp.value && nvInp.value < cDateInp.value) { showFieldError(nvInp, 'Next visit cannot be before checkup date.'); valid = false; }

                if (isBookOnly) {
                    if (!valid) return;
                    const newId = state.db.nextCheckupId++;
                    state.db.checkups.push({ checkup_id: newId, patient_id: ptSel.value, doctor_id: docSel.value, checkup_date: cDateInp.value, blood_pressure: null, weight_kg: null, diagnosis: null, next_visit_date: nvInp.value || null });
                    setFlash('success', `Checkup #${newId} booked for patient ${ptSel.value} (awaiting doctor vitals & diagnosis).`);
                    state.preselectPatientId = '';
                    saveDB(state.db);
                    render();
                    return;
                }

                const bpInp = checkupForm.querySelector('[name="blood_pressure"]');
                const wtInp = checkupForm.querySelector('[name="weight_kg"]');
                const diagInp = checkupForm.querySelector('[name="diagnosis"]');

                let bpNorm = bpInp.value.trim();
                const bpMatch = bpNorm.match(/^(\d{2,3})\s*\/\s*(\d{2,3})$/);
                if (!bpMatch) { showFieldError(bpInp, 'Use Systolic/Diastolic format (e.g., 120/80).'); valid = false; }
                else {
                    const sys = parseInt(bpMatch[1], 10); const dia = parseInt(bpMatch[2], 10);
                    if (sys < 60 || sys > 260 || dia < 35 || dia > 160 || sys <= dia) { showFieldError(bpInp, 'BP must be 60–260 / 35–160 mmHg with systolic > diastolic.'); valid = false; }
                    else bpNorm = `${sys}/${dia}`;
                }
                const wt = parseFloat(wtInp.value);
                if (isNaN(wt) || wt <= 0 || wt > 350) { showFieldError(wtInp, 'Enter positive weight (0.5–350 kg).'); valid = false; }
                if (diagInp.value.trim().length < 4) { showFieldError(diagInp, 'Enter diagnosis (at least 4 characters).'); valid = false; }
                if (!valid) return;

                if (cid === 0) {
                    const newId = state.db.nextCheckupId++;
                    state.db.checkups.push({ checkup_id: newId, patient_id: ptSel.value, doctor_id: docSel.value, checkup_date: cDateInp.value, blood_pressure: bpNorm, weight_kg: Math.round(wt * 100) / 100, diagnosis: diagInp.value.trim(), next_visit_date: nvInp.value || null });
                    setFlash('success', `Checkup #${newId} recorded for patient ${ptSel.value}.`);
                } else {
                    const ex = state.db.checkups.find((c) => c.checkup_id === cid);
                    if (ex) {
                        ex.patient_id = ptSel.value; ex.doctor_id = docSel.value; ex.checkup_date = cDateInp.value;
                        ex.blood_pressure = bpNorm; ex.weight_kg = Math.round(wt * 100) / 100;
                        ex.diagnosis = diagInp.value.trim(); ex.next_visit_date = nvInp.value || null;
                        setFlash('success', `Checkup #${cid} updated with vitals & diagnosis.`);
                    }
                    state.editCheckupId = null;
                }
                state.preselectPatientId = '';
                saveDB(state.db);
                render();
            });
        }

        const cancelEditChk = document.getElementById('cancelEditCheckup');
        if (cancelEditChk) cancelEditChk.addEventListener('click', () => { state.editCheckupId = null; render(); });
        app.querySelectorAll('[data-edit-checkup]').forEach((btn) => btn.addEventListener('click', () => navigate('checkups', { editCheckupId: parseInt(btn.getAttribute('data-edit-checkup'), 10) })));
        app.querySelectorAll('[data-add-test-for]').forEach((btn) => btn.addEventListener('click', () => { const cid = parseInt(btn.getAttribute('data-add-test-for'), 10); state.testFilterCheckupId = cid; navigate('test_results', { preselectCheckupId: cid }); }));
        app.querySelectorAll('[data-log-checkup-for]').forEach((btn) => btn.addEventListener('click', () => navigate('checkups', { preselectPatientId: btn.getAttribute('data-log-checkup-for') })));

        // Lab Results
        const testContainer = document.getElementById('testRowsContainer');
        const addTestRowBtn = document.getElementById('addTestRowBtn');
        if (testContainer && addTestRowBtn) {
            const refreshRemove = () => {
                const rows = testContainer.querySelectorAll('.test-row');
                rows.forEach((r) => { const b = r.querySelector('.remove-test-row'); if (b) b.disabled = rows.length <= 1; });
            };
            addTestRowBtn.addEventListener('click', () => {
                const clone = testContainer.querySelector('.test-row').cloneNode(true);
                clone.querySelectorAll('input').forEach((inp) => { inp.value = ''; clearFieldError(inp); });
                testContainer.appendChild(clone); attachLiveClear(clone); refreshRemove();
            });
            testContainer.addEventListener('click', (e) => {
                const rm = e.target.closest('.remove-test-row');
                if (rm && testContainer.querySelectorAll('.test-row').length > 1) { rm.closest('.test-row').remove(); refreshRemove(); }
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
                if (!cid) { showFieldError(cidSel, 'Select a linked checkup record.'); valid = false; }
                const rows = [];
                testForm.querySelectorAll('.test-row').forEach((row) => {
                    const n = row.querySelector('[name="test_name[]"]'); const v = row.querySelector('[name="result_value[]"]'); const u = row.querySelector('[name="unit[]"]');
                    if (n.value.trim().length < 2) { showFieldError(n, 'Test name required.'); valid = false; }
                    if (!v.value.trim()) { showFieldError(v, 'Value required.'); valid = false; }
                    if (!u.value.trim()) { showFieldError(u, 'Unit required.'); valid = false; }
                    rows.push({ test_name: n.value.trim(), result_value: v.value.trim(), unit: u.value.trim() });
                });
                if (!valid) return;
                rows.forEach((r) => state.db.test_results.push({ result_id: state.db.nextResultId++, checkup_id: cid, ...r }));
                saveDB(state.db);
                state.testFilterCheckupId = cid; state.preselectCheckupId = cid;
                setFlash('success', `${rows.length} lab test result(s) saved for Checkup #${cid}.`);
                render();
            });
        }

        app.querySelectorAll('[data-delete-result]').forEach((btn) => btn.addEventListener('click', () => {
            const rid = parseInt(btn.getAttribute('data-delete-result'), 10);
            if (confirm(`Delete test result #${rid}?`)) { state.db.test_results = state.db.test_results.filter((r) => r.result_id !== rid); saveDB(state.db); setFlash('success', `Test result #${rid} deleted.`); render(); }
        }));
        const clearTestFilter = document.getElementById('clearTestFilter');
        if (clearTestFilter) clearTestFilter.addEventListener('click', () => { state.testFilterCheckupId = 0; render(); });

        const historyForm = document.getElementById('historySearchForm');
        if (historyForm) historyForm.addEventListener('submit', (e) => { e.preventDefault(); state.historyQuery = document.getElementById('historySearchInput').value; state.historyPatientId = ''; render(); });
        const clearHist = document.getElementById('clearHistorySearch');
        if (clearHist) clearHist.addEventListener('click', () => { state.historyQuery = ''; state.historyPatientId = ''; render(); });
        const toggleOrder = document.getElementById('toggleHistoryOrder');
        if (toggleOrder) toggleOrder.addEventListener('click', () => { state.historyOrder = state.historyOrder === 'asc' ? 'desc' : 'asc'; render(); });

        const doctorForm = document.getElementById('doctorForm');
        if (doctorForm) {
            attachLiveClear(doctorForm);
            doctorForm.addEventListener('submit', (e) => {
                e.preventDefault();
                let valid = true;
                const dInp = doctorForm.querySelector('[name="doctor_id"]'); const nInp = doctorForm.querySelector('[name="name"]'); const sInp = doctorForm.querySelector('[name="specialization"]'); const eInp = doctorForm.querySelector('[name="email"]');
                const did = dInp.value.trim().toUpperCase(); const name = nInp.value.trim(); const spec = sInp.value.trim(); const email = eInp.value.trim();
                if (!/^[A-Za-z0-9\-]{3,20}$/.test(did)) { showFieldError(dInp, 'Doctor ID must be 3–20 characters.'); valid = false; }
                else if (findDoctor(did)) { showFieldError(dInp, 'Doctor ID already exists.'); valid = false; }
                if (name.length < 2) { showFieldError(nInp, 'Doctor name required.'); valid = false; }
                if (spec.length < 2) { showFieldError(sInp, 'Specialization required.'); valid = false; }
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showFieldError(eInp, 'Valid email required.'); valid = false; }
                if (!valid) return;
                state.db.doctors.push({ doctor_id: did, name, specialization: spec, email });
                saveDB(state.db); setFlash('success', `Doctor "${name}" added.`); render();
            });
        }
        app.querySelectorAll('[data-delete-doctor]').forEach((btn) => btn.addEventListener('click', () => {
            const did = btn.getAttribute('data-delete-doctor');
            if (confirm(`Delete doctor ${did}?`)) { state.db.doctors = state.db.doctors.filter((d) => d.doctor_id !== did); saveDB(state.db); setFlash('success', `Doctor ${did} deleted.`); render(); }
        }));
    }

    function render() {
        const app = document.getElementById('app');
        if (state.user) app.innerHTML = renderAppShell();
        else app.innerHTML = state.authView === 'register' ? renderRegister() : renderLogin();
        bindEvents();
    }

    render();
})();
