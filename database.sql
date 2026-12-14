-- ============================================================================
-- Health Checkup Record Management System (SEPM AAT-2 | USN: 1MJ24CD044)
-- Normalized MySQL Schema & Realistic Sample Seed Data
-- ============================================================================

CREATE DATABASE IF NOT EXISTS health_checkup_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE health_checkup_db;

-- Drop tables in reverse foreign-key dependency order for clean re-imports
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS test_result;
DROP TABLE IF EXISTS checkup;
DROP TABLE IF EXISTS patient;
DROP TABLE IF EXISTS doctor;

-- ----------------------------------------------------------------------------
-- 1. Doctor Table
-- ----------------------------------------------------------------------------
CREATE TABLE doctor (
    doctor_id VARCHAR(20) NOT NULL,
    name VARCHAR(100) NOT NULL,
    specialization VARCHAR(100) NOT NULL,
    email VARCHAR(120) NOT NULL,
    PRIMARY KEY (doctor_id),
    UNIQUE KEY uq_doctor_email (email)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 2. Patient Table
--    - Age is NEVER stored redundantly; it is computed dynamically from
--      date_of_birth using TIMESTAMPDIFF(YEAR, date_of_birth, CURDATE()).
--    - Each patient can have their own unique username & bcrypt password_hash
--      to log in and enter/update their personal phone & intake_notes.
-- ----------------------------------------------------------------------------
CREATE TABLE patient (
    patient_id VARCHAR(20) NOT NULL,
    name VARCHAR(100) NOT NULL,
    date_of_birth DATE NOT NULL,
    gender ENUM('Male', 'Female', 'Other') NOT NULL,
    phone VARCHAR(20) NOT NULL,
    username VARCHAR(50) DEFAULT NULL,
    password_hash VARCHAR(255) DEFAULT NULL,
    intake_notes TEXT DEFAULT NULL,
    PRIMARY KEY (patient_id),
    UNIQUE KEY uq_patient_username (username),
    KEY idx_patient_name (name),
    KEY idx_patient_phone (phone)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 3. Checkup Table
--    - Receptionists can book a checkup (vitals/diagnosis initially NULL).
--    - Doctors record/complete blood_pressure, weight_kg, diagnosis, next_visit_date.
-- ----------------------------------------------------------------------------
CREATE TABLE checkup (
    checkup_id INT NOT NULL AUTO_INCREMENT,
    patient_id VARCHAR(20) NOT NULL,
    doctor_id VARCHAR(20) NOT NULL,
    checkup_date DATE NOT NULL,
    blood_pressure VARCHAR(15) DEFAULT NULL,
    weight_kg DECIMAL(5,2) DEFAULT NULL,
    diagnosis TEXT DEFAULT NULL,
    next_visit_date DATE DEFAULT NULL,
    PRIMARY KEY (checkup_id),
    KEY idx_checkup_patient (patient_id),
    KEY idx_checkup_doctor (doctor_id),
    KEY idx_checkup_date (checkup_date),
    KEY idx_next_visit (next_visit_date),
    CONSTRAINT fk_checkup_patient
        FOREIGN KEY (patient_id) REFERENCES patient (patient_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_checkup_doctor
        FOREIGN KEY (doctor_id) REFERENCES doctor (doctor_id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=1001;

-- ----------------------------------------------------------------------------
-- 4. Test Result Table
-- ----------------------------------------------------------------------------
CREATE TABLE test_result (
    result_id INT NOT NULL AUTO_INCREMENT,
    checkup_id INT NOT NULL,
    test_name VARCHAR(120) NOT NULL,
    result_value VARCHAR(80) NOT NULL,
    unit VARCHAR(40) NOT NULL,
    PRIMARY KEY (result_id),
    KEY idx_result_checkup (checkup_id),
    CONSTRAINT fk_test_result_checkup
        FOREIGN KEY (checkup_id) REFERENCES checkup (checkup_id)
        ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=5001;

-- ----------------------------------------------------------------------------
-- 5. Staff Users Table (Role-Based Access Control for Clinical & Admin Staff)
--    Supports: Admin, Receptionist, Doctor, Lab Technician
--    (Patient accounts authenticate directly via patient.username & password_hash)
-- ----------------------------------------------------------------------------
CREATE TABLE users (
    user_id INT NOT NULL AUTO_INCREMENT,
    username VARCHAR(50) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role ENUM('Admin', 'Receptionist', 'Doctor', 'Lab Technician') NOT NULL,
    linked_doctor_id VARCHAR(20) DEFAULT NULL,
    PRIMARY KEY (user_id),
    UNIQUE KEY uq_users_username (username),
    CONSTRAINT fk_user_doctor
        FOREIGN KEY (linked_doctor_id) REFERENCES doctor (doctor_id)
        ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- ============================================================================
-- Seed Data
-- ============================================================================

INSERT INTO doctor (doctor_id, name, specialization, email) VALUES
('DOC-101', 'Dr. Ananya Rao', 'General Medicine', 'ananya.rao@medicare-clinic.local'),
('DOC-102', 'Dr. Vikram Sethi', 'Cardiology', 'vikram.sethi@medicare-clinic.local'),
('DOC-103', 'Dr. Meera Nair', 'Endocrinology', 'meera.nair@medicare-clinic.local'),
('DOC-104', 'Dr. Rohan Kulkarni', 'Pulmonology', 'rohan.kulkarni@medicare-clinic.local');

-- All demo patients use password: "password"
INSERT INTO patient (patient_id, name, date_of_birth, gender, phone, username, password_hash, intake_notes) VALUES
('PAT-1001', 'Aarav Sharma', '1991-04-18', 'Male', '9845011223', 'patient', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'No known drug allergies. Prefer morning checkups; mild seasonal sinus sensitivity.'),
('PAT-1002', 'Priya Deshmukh', '1986-11-05', 'Female', '9880234567', 'priya', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Reporting afternoon fatigue; vegetarian diet, family history of Type 2 diabetes.'),
('PAT-1003', 'Karthik Reddy', '1974-07-22', 'Male', '9900147852', 'karthik', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Monitoring home BP twice weekly; occasional mild morning headache.'),
('PAT-1004', 'Sneha Iyer', '1998-02-14', 'Female', '9741258963', 'sneha', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Taking prescribed iron tablets after lunch; experiencing improved energy levels.'),
('PAT-1005', 'Mohammed Farhan', '1965-09-30', 'Male', '9611369258', 'farhan', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Sensitive to dust and cold air; carries rescue inhaler.'),
('PAT-1006', 'Divya Menon', '2003-06-12', 'Female', '9844785123', 'divya', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Annual college sports fitness clearance; no current symptoms.');

INSERT INTO checkup (checkup_id, patient_id, doctor_id, checkup_date, blood_pressure, weight_kg, diagnosis, next_visit_date) VALUES
(1001, 'PAT-1001', 'DOC-101', DATE_SUB(CURDATE(), INTERVAL 45 DAY), '126/82', 74.50, 'Mild seasonal upper respiratory tract infection; advised hydration and rest.', DATE_SUB(CURDATE(), INTERVAL 31 DAY)),
(1002, 'PAT-1001', 'DOC-101', DATE_SUB(CURDATE(), INTERVAL 10 DAY), '118/78', 73.80, 'Routine follow-up: symptoms fully resolved, vitals stable.', DATE_ADD(CURDATE(), INTERVAL 20 DAY)),
(1003, 'PAT-1002', 'DOC-103', DATE_SUB(CURDATE(), INTERVAL 30 DAY), '132/84', 65.20, 'Borderline HbA1c and mild hypothyroidism; started lifestyle and dietary guidance.', DATE_ADD(CURDATE(), INTERVAL 5 DAY)),
(1004, 'PAT-1003', 'DOC-102', DATE_SUB(CURDATE(), INTERVAL 18 DAY), '148/94', 84.00, 'Stage 2 hypertension and dyslipidemia; prescribed antihypertensive regimen and low-sodium diet.', DATE_ADD(CURDATE(), INTERVAL 3 DAY)),
(1005, 'PAT-1004', 'DOC-101', DATE_SUB(CURDATE(), INTERVAL 7 DAY), '112/72', 55.40, 'Mild iron-deficiency anemia; prescribed oral iron supplementation for 8 weeks.', DATE_ADD(CURDATE(), INTERVAL 14 DAY)),
(1006, 'PAT-1005', 'DOC-104', DATE_SUB(CURDATE(), INTERVAL 5 DAY), '136/86', 78.60, 'Chronic allergic bronchitis; spirometry normal, prescribed inhaled bronchodilator.', DATE_ADD(CURDATE(), INTERVAL 10 DAY)),
(1007, 'PAT-1006', 'DOC-101', CURDATE(), '114/74', 58.00, 'Annual preventive wellness checkup; all baseline parameters within normal limits.', DATE_ADD(CURDATE(), INTERVAL 180 DAY));

INSERT INTO test_result (checkup_id, test_name, result_value, unit) VALUES
(1001, 'Complete Blood Count (WBC)', '9.4', '10^3/uL'),
(1001, 'C-Reactive Protein (CRP)', '6.2', 'mg/L'),
(1002, 'Fasting Blood Glucose', '92', 'mg/dL'),
(1003, 'HbA1c', '6.3', '%'),
(1003, 'TSH (Thyroid Stimulating Hormone)', '5.4', 'mIU/L'),
(1004, 'Total Cholesterol', '238', 'mg/dL'),
(1004, 'LDL Cholesterol', '156', 'mg/dL'),
(1004, 'Serum Creatinine', '1.05', 'mg/dL'),
(1005, 'Hemoglobin', '10.6', 'g/dL'),
(1005, 'Serum Ferritin', '14', 'ng/mL'),
(1006, 'Peak Expiratory Flow Rate', '410', 'L/min'),
(1006, 'SpO2 (Resting)', '98', '%'),
(1007, 'Fasting Blood Glucose', '86', 'mg/dL'),
(1007, 'Hemoglobin', '13.4', 'g/dL');

-- Default Staff Demo Users (password for all demo accounts: "password")
-- Standard PHP password_hash('password', PASSWORD_BCRYPT) hash
INSERT INTO users (username, password_hash, full_name, role, linked_doctor_id) VALUES
('admin', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'System Administrator', 'Admin', NULL),
('reception', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Kavya Sharma (Front Desk)', 'Receptionist', NULL),
('doctor', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Dr. Ananya Rao', 'Doctor', 'DOC-101'),
('labtech', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Suresh Babu (Lab Tech)', 'Lab Technician', NULL);
