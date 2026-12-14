/**
 * Client-Side Validation, Live Age Calculation, & Interactive UI Helpers
 * Health Checkup Record Management System (SEPM AAT-2 | USN: 1MJ24CD044)
 */

(function () {
    'use strict';

    // ------------------------------------------------------------------------
    // Responsive Sidebar Toggle
    // ------------------------------------------------------------------------
    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('sidebarBackdrop');
    const menuToggle = document.getElementById('menuToggle');

    function closeSidebar() {
        if (sidebar) sidebar.classList.remove('open');
        if (backdrop) backdrop.classList.remove('open');
    }

    if (menuToggle && sidebar) {
        menuToggle.addEventListener('click', function () {
            sidebar.classList.toggle('open');
            if (backdrop) backdrop.classList.toggle('open');
        });
    }
    if (backdrop) {
        backdrop.addEventListener('click', closeSidebar);
    }

    // ------------------------------------------------------------------------
    // Inline Error Display Helpers
    // ------------------------------------------------------------------------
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
        form.querySelectorAll('input, select, textarea').forEach(function (el) {
            el.addEventListener('input', function () {
                clearFieldError(el);
            });
            el.addEventListener('change', function () {
                clearFieldError(el);
            });
        });
    }

    function focusFirstError(form) {
        const firstInvalid = form.querySelector('.is-invalid');
        if (firstInvalid) {
            firstInvalid.focus();
            firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }

    function todayISO() {
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    // ------------------------------------------------------------------------
    // 1. Live DOB -> Age Calculation Preview (Patient Registration)
    // ------------------------------------------------------------------------
    const dobInput = document.getElementById('date_of_birth');
    const agePreview = document.getElementById('age_preview');

    function computeAgeFromDOB(dobStr) {
        if (!dobStr) return null;
        const parts = dobStr.split('-').map(Number);
        if (parts.length !== 3 || parts.some(isNaN)) return null;
        const birth = new Date(parts[0], parts[1] - 1, parts[2]);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (birth > today) return -1;

        let age = today.getFullYear() - birth.getFullYear();
        const monthDiff = today.getMonth() - birth.getMonth();
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
            age--;
        }
        return age;
    }

    function updateAgePreview() {
        if (!dobInput || !agePreview) return;
        const age = computeAgeFromDOB(dobInput.value);
        if (age === null) {
            agePreview.textContent = 'Select a Date of Birth to preview age';
        } else if (age < 0) {
            agePreview.textContent = 'Invalid: Date of birth cannot be in the future';
        } else if (age > 125) {
            agePreview.textContent = 'Invalid: Age exceeds realistic limit (125 yrs)';
        } else {
            agePreview.textContent = `Calculated Age: ${age} year${age === 1 ? '' : 's'}`;
        }
    }

    if (dobInput && agePreview) {
        dobInput.addEventListener('input', updateAgePreview);
        dobInput.addEventListener('change', updateAgePreview);
        updateAgePreview();
    }

    // ------------------------------------------------------------------------
    // 2. Patient Registration / Edit Form Validation
    // ------------------------------------------------------------------------
    const patientForm = document.getElementById('patientForm');
    if (patientForm) {
        attachLiveClear(patientForm);
        patientForm.addEventListener('submit', function (e) {
            let valid = true;

            const pid = patientForm.querySelector('[name="patient_id"]');
            const name = patientForm.querySelector('[name="name"]');
            const dob = patientForm.querySelector('[name="date_of_birth"]');
            const gender = patientForm.querySelector('[name="gender"]');
            const phone = patientForm.querySelector('[name="phone"]');

            if (pid && !pid.readOnly) {
                const pidVal = pid.value.trim();
                if (!/^[A-Za-z0-9\-]{3,20}$/.test(pidVal)) {
                    showFieldError(pid, 'Patient ID must be 3–20 characters (letters, numbers, or hyphens, e.g., PAT-1007).');
                    valid = false;
                }
            }

            if (name) {
                const nameVal = name.value.trim();
                if (nameVal.length < 2 || nameVal.length > 100 || !/^[A-Za-z][A-Za-z\s.'-]{1,99}$/.test(nameVal)) {
                    showFieldError(name, 'Enter a valid full name (2–100 characters; letters and spaces only).');
                    valid = false;
                }
            }

            if (dob) {
                const age = computeAgeFromDOB(dob.value);
                if (age === null) {
                    showFieldError(dob, 'Please enter a valid date of birth.');
                    valid = false;
                } else if (age < 0) {
                    showFieldError(dob, 'Date of birth cannot be in the future.');
                    valid = false;
                } else if (age > 125) {
                    showFieldError(dob, 'Please enter a realistic date of birth (age 0–125).');
                    valid = false;
                }
            }

            if (gender && !['Male', 'Female', 'Other'].includes(gender.value)) {
                showFieldError(gender, 'Please select a gender.');
                valid = false;
            }

            if (phone) {
                const digitsOnly = phone.value.replace(/[\s\-+()]/g, '');
                if (!/^\d{10,15}$/.test(digitsOnly)) {
                    showFieldError(phone, 'Enter a valid phone number containing 10 to 15 digits.');
                    valid = false;
                }
            }

            const ptUser = patientForm.querySelector('[name="username"]');
            const ptPass = patientForm.querySelector('[name="password"]');
            if (ptUser && ptUser.value.trim()) {
                if (!/^[a-z0-9._-]{3,30}$/i.test(ptUser.value.trim())) {
                    showFieldError(ptUser, 'Username must be 3–30 characters (letters, numbers, dots, underscores, hyphens).');
                    valid = false;
                }
                const isCreate = patientForm.querySelector('[name="action"]')?.value === 'create';
                if (isCreate && ptPass && ptPass.value.length < 6) {
                    showFieldError(ptPass, 'Password must be at least 6 characters when setting a login username.');
                    valid = false;
                }
            }
            if (ptPass && ptPass.value.length > 0 && ptPass.value.length < 6) {
                showFieldError(ptPass, 'Password must be at least 6 characters.');
                valid = false;
            }
            if (ptPass && ptPass.value.length > 0 && ptUser && !ptUser.value.trim()) {
                showFieldError(ptUser, 'Enter a username when setting a password.');
                valid = false;
            }

            if (!valid) {
                e.preventDefault();
                focusFirstError(patientForm);
            }
        });
    }

    // ------------------------------------------------------------------------
    // 2b. Patient Self-Registration Form Validation (register.php)
    // ------------------------------------------------------------------------
    const registerForm = document.getElementById('patientRegisterForm');
    if (registerForm) {
        attachLiveClear(registerForm);
        registerForm.addEventListener('submit', function (e) {
            let valid = true;
            const uname = registerForm.querySelector('[name="username"]');
            const pass = registerForm.querySelector('[name="password"]');
            const cpass = registerForm.querySelector('[name="confirm_password"]');
            const name = registerForm.querySelector('[name="name"]');
            const dob = registerForm.querySelector('[name="date_of_birth"]');
            const gender = registerForm.querySelector('[name="gender"]');
            const phone = registerForm.querySelector('[name="phone"]');

            if (uname && !/^[a-z0-9._-]{3,30}$/i.test(uname.value.trim())) {
                showFieldError(uname, 'Username must be 3–30 characters (letters, numbers, ., _, -).');
                valid = false;
            }
            if (pass && pass.value.length < 6) {
                showFieldError(pass, 'Password must be at least 6 characters.');
                valid = false;
            }
            if (cpass && pass && cpass.value !== pass.value) {
                showFieldError(cpass, 'Passwords do not match.');
                valid = false;
            }
            if (name) {
                const nameVal = name.value.trim();
                if (nameVal.length < 2 || nameVal.length > 100 || !/^[A-Za-z][A-Za-z\s.'-]{1,99}$/.test(nameVal)) {
                    showFieldError(name, 'Enter a valid full name (2–100 characters; letters and spaces only).');
                    valid = false;
                }
            }
            if (dob) {
                const age = computeAgeFromDOB(dob.value);
                if (age === null || age < 0 || age > 125) {
                    showFieldError(dob, 'Please enter a valid date of birth (not in future, age 0–125).');
                    valid = false;
                }
            }
            if (gender && !['Male', 'Female', 'Other'].includes(gender.value)) {
                showFieldError(gender, 'Please select a gender.');
                valid = false;
            }
            if (phone) {
                const digits = phone.value.replace(/[\s\-+()]/g, '');
                if (!/^\d{10,15}$/.test(digits)) {
                    showFieldError(phone, 'Enter a valid phone number containing 10 to 15 digits.');
                    valid = false;
                }
            }

            if (!valid) {
                e.preventDefault();
                focusFirstError(registerForm);
            }
        });
    }

    // ------------------------------------------------------------------------
    // 2c. Patient Self-Service Intake & Profile Update (patient_profile.php)
    // ------------------------------------------------------------------------
    const intakeForm = document.getElementById('patientIntakeForm');
    if (intakeForm) {
        attachLiveClear(intakeForm);
        intakeForm.addEventListener('submit', function (e) {
            let valid = true;
            const phone = intakeForm.querySelector('[name="phone"]');
            const npass = intakeForm.querySelector('[name="new_password"]');
            const cpass = intakeForm.querySelector('[name="confirm_password"]');

            if (phone) {
                const digits = phone.value.replace(/[\s\-+()]/g, '');
                if (!/^\d{10,15}$/.test(digits)) {
                    showFieldError(phone, 'Enter a valid phone number containing 10 to 15 digits.');
                    valid = false;
                }
            }
            if (npass && npass.value.length > 0) {
                if (npass.value.length < 6) {
                    showFieldError(npass, 'New password must be at least 6 characters.');
                    valid = false;
                }
                if (cpass && cpass.value !== npass.value) {
                    showFieldError(cpass, 'Passwords do not match.');
                    valid = false;
                }
            }

            if (!valid) {
                e.preventDefault();
                focusFirstError(intakeForm);
            }
        });
    }

    // ------------------------------------------------------------------------
    // 3. Checkup & Vitals Form Validation + Live Intake Preview
    // ------------------------------------------------------------------------
    const checkupForm = document.getElementById('checkupForm');
    const intakePreviewBox = document.getElementById('patientIntakePreviewBox');
    const intakePreviewText = document.getElementById('patientIntakePreviewText');

    function updatePatientIntakePreview() {
        if (!checkupForm || !intakePreviewBox || !intakePreviewText) return;
        const patientSel = checkupForm.querySelector('[name="patient_id"]');
        if (!patientSel) return;
        const opt = patientSel.options[patientSel.selectedIndex];
        if (!opt || !opt.value) {
            intakePreviewBox.style.display = 'none';
            return;
        }
        const intake = opt.getAttribute('data-intake') || '';
        const phone = opt.getAttribute('data-phone') || '';
        intakePreviewBox.style.display = 'block';
        intakePreviewText.textContent = intake
            ? `${intake} (Phone: ${phone})`
            : `No self-entered intake notes on file yet. (Phone: ${phone})`;
    }

    if (checkupForm) {
        const patientSelForPreview = checkupForm.querySelector('[name="patient_id"]');
        if (patientSelForPreview) {
            patientSelForPreview.addEventListener('change', updatePatientIntakePreview);
            updatePatientIntakePreview();
        }

        attachLiveClear(checkupForm);
        checkupForm.addEventListener('submit', function (e) {
            let valid = true;
            const isBookOnly = checkupForm.getAttribute('data-mode') === 'book';

            const patientSel = checkupForm.querySelector('[name="patient_id"]');
            const doctorSel = checkupForm.querySelector('[name="doctor_id"]');
            const checkupDate = checkupForm.querySelector('[name="checkup_date"]');
            const bpInput = checkupForm.querySelector('[name="blood_pressure"]');
            const weightInput = checkupForm.querySelector('[name="weight_kg"]');
            const diagnosisInput = checkupForm.querySelector('[name="diagnosis"]');
            const nextVisitInput = checkupForm.querySelector('[name="next_visit_date"]');

            if (patientSel && !patientSel.value.trim()) {
                showFieldError(patientSel, 'Please select a registered patient.');
                valid = false;
            }

            if (doctorSel && !doctorSel.value.trim()) {
                showFieldError(doctorSel, 'Please select the attending doctor.');
                valid = false;
            }

            if (checkupDate) {
                if (!checkupDate.value) {
                    showFieldError(checkupDate, 'Checkup date is required.');
                    valid = false;
                } else if (!isBookOnly && checkupDate.value > todayISO()) {
                    showFieldError(checkupDate, 'Checkup date cannot be in the future.');
                    valid = false;
                }
            }

            if (!isBookOnly && bpInput) {
                const bpVal = bpInput.value.trim();
                const match = bpVal.match(/^(\d{2,3})\s*\/\s*(\d{2,3})$/);
                if (!match) {
                    showFieldError(bpInput, 'Use Systolic/Diastolic format (e.g., 120/80).');
                    valid = false;
                } else {
                    const sys = parseInt(match[1], 10);
                    const dia = parseInt(match[2], 10);
                    if (sys < 60 || sys > 260 || dia < 35 || dia > 160) {
                        showFieldError(bpInput, 'BP must be within realistic clinical bounds (60–260 / 35–160 mmHg).');
                        valid = false;
                    } else if (sys <= dia) {
                        showFieldError(bpInput, 'Systolic pressure (first number) must be higher than diastolic pressure.');
                        valid = false;
                    } else {
                        bpInput.value = `${sys}/${dia}`;
                    }
                }
            }

            if (weightInput) {
                const wt = parseFloat(weightInput.value);
                if (isNaN(wt) || wt <= 0 || wt > 350) {
                    showFieldError(weightInput, 'Enter a realistic positive weight between 0.5 and 350 kg.');
                    valid = false;
                }
            }

            if (diagnosisInput) {
                if (diagnosisInput.value.trim().length < 4) {
                    showFieldError(diagnosisInput, 'Please enter clinical diagnosis / observations (at least 4 characters).');
                    valid = false;
                }
            }

            if (nextVisitInput && nextVisitInput.value) {
                if (checkupDate && checkupDate.value && nextVisitInput.value < checkupDate.value) {
                    showFieldError(nextVisitInput, 'Next visit date cannot be earlier than the checkup date.');
                    valid = false;
                }
            }

            if (!valid) {
                e.preventDefault();
                focusFirstError(checkupForm);
            }
        });
    }

    // ------------------------------------------------------------------------
    // 4. Lab / Test Results Dynamic Rows & Validation
    // ------------------------------------------------------------------------
    const testRowsContainer = document.getElementById('testRowsContainer');
    const addTestRowBtn = document.getElementById('addTestRowBtn');
    const testResultForm = document.getElementById('testResultForm');

    function updateRemoveButtons() {
        if (!testRowsContainer) return;
        const rows = testRowsContainer.querySelectorAll('.test-row');
        rows.forEach(function (row) {
            const btn = row.querySelector('.remove-test-row');
            if (btn) {
                btn.disabled = rows.length <= 1;
            }
        });
    }

    if (testRowsContainer && addTestRowBtn) {
        addTestRowBtn.addEventListener('click', function () {
            const firstRow = testRowsContainer.querySelector('.test-row');
            if (!firstRow) return;
            const clone = firstRow.cloneNode(true);
            clone.querySelectorAll('input').forEach(function (inp) {
                inp.value = '';
                clearFieldError(inp);
            });
            testRowsContainer.appendChild(clone);
            attachLiveClear(clone);
            updateRemoveButtons();
        });

        testRowsContainer.addEventListener('click', function (e) {
            const removeBtn = e.target.closest('.remove-test-row');
            if (!removeBtn) return;
            const rows = testRowsContainer.querySelectorAll('.test-row');
            if (rows.length > 1) {
                removeBtn.closest('.test-row').remove();
                updateRemoveButtons();
            }
        });

        updateRemoveButtons();
    }

    if (testResultForm) {
        attachLiveClear(testResultForm);
        testResultForm.addEventListener('submit', function (e) {
            let valid = true;

            const checkupSelect = testResultForm.querySelector('[name="checkup_id"]');
            if (checkupSelect && !checkupSelect.value) {
                showFieldError(checkupSelect, 'Please select the linked checkup record.');
                valid = false;
            }

            const rows = testResultForm.querySelectorAll('.test-row');
            rows.forEach(function (row) {
                const nameInp = row.querySelector('[name="test_name[]"]');
                const valInp = row.querySelector('[name="result_value[]"]');
                const unitInp = row.querySelector('[name="unit[]"]');

                if (nameInp && nameInp.value.trim().length < 2) {
                    showFieldError(nameInp, 'Test name is required.');
                    valid = false;
                }
                if (valInp && !valInp.value.trim()) {
                    showFieldError(valInp, 'Result value is required.');
                    valid = false;
                }
                if (unitInp && !unitInp.value.trim()) {
                    showFieldError(unitInp, 'Unit is required (e.g., mg/dL, %, g/dL).');
                    valid = false;
                }
            });

            if (!valid) {
                e.preventDefault();
                focusFirstError(testResultForm);
            }
        });
    }

    // ------------------------------------------------------------------------
    // 5. Doctor Form Validation
    // ------------------------------------------------------------------------
    const doctorForm = document.getElementById('doctorForm');
    if (doctorForm) {
        attachLiveClear(doctorForm);
        doctorForm.addEventListener('submit', function (e) {
            let valid = true;
            const did = doctorForm.querySelector('[name="doctor_id"]');
            const name = doctorForm.querySelector('[name="name"]');
            const spec = doctorForm.querySelector('[name="specialization"]');
            const email = doctorForm.querySelector('[name="email"]');

            if (did && !did.readOnly && !/^[A-Za-z0-9\-]{3,20}$/.test(did.value.trim())) {
                showFieldError(did, 'Doctor ID must be 3–20 characters (e.g., DOC-105).');
                valid = false;
            }
            if (name && name.value.trim().length < 2) {
                showFieldError(name, 'Doctor name is required.');
                valid = false;
            }
            if (spec && spec.value.trim().length < 2) {
                showFieldError(spec, 'Specialization is required.');
                valid = false;
            }
            if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
                showFieldError(email, 'Enter a valid email address.');
                valid = false;
            }

            if (!valid) {
                e.preventDefault();
                focusFirstError(doctorForm);
            }
        });
    }

    // ------------------------------------------------------------------------
    // 6. Login Form Validation & Quick Demo Switcher
    // ------------------------------------------------------------------------
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        attachLiveClear(loginForm);
        loginForm.addEventListener('submit', function (e) {
            let valid = true;
            const uname = loginForm.querySelector('[name="username"]');
            const pass = loginForm.querySelector('[name="password"]');

            if (uname && !uname.value.trim()) {
                showFieldError(uname, 'Username is required.');
                valid = false;
            }
            if (pass && !pass.value) {
                showFieldError(pass, 'Password is required.');
                valid = false;
            }
            if (!valid) {
                e.preventDefault();
                focusFirstError(loginForm);
            }
        });
    }

    document.querySelectorAll('.demo-role-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
            const username = btn.getAttribute('data-username');
            const password = btn.getAttribute('data-password');
            const role = btn.getAttribute('data-role');
            if (!loginForm) return;
            const u = loginForm.querySelector('[name="username"]');
            const p = loginForm.querySelector('[name="password"]');
            const r = loginForm.querySelector('[name="role_hint"]');
            if (u) u.value = username || '';
            if (p) p.value = password || '';
            if (r) r.value = role || '';
            loginForm.submit();
        });
    });

    // ------------------------------------------------------------------------
    // 7. Live Quick Search Filter on Registered Patients Table
    // ------------------------------------------------------------------------
    const quickSearchInput = document.getElementById('patientQuickSearch');
    if (quickSearchInput) {
        quickSearchInput.addEventListener('input', function () {
            const term = quickSearchInput.value.trim().toLowerCase();
            document.querySelectorAll('[data-patient-row]').forEach(function (row) {
                const hay = row.getAttribute('data-search') || '';
                row.style.display = (!term || hay.includes(term)) ? '' : 'none';
            });
        });
    }
})();
