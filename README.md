# Health Checkup Record Management System (MediCare EHR)

> **Course / Project:** SEPM AAT-2  
> **USN:** `1MJ24CD044`  
> **Tech Stack:** HTML5, CSS3, Vanilla JavaScript, PHP 8+ (PDO), MySQL 8 / MariaDB

A clean, responsive, role-based **Health Checkup Record Management System** featuring individual patient registration (with unique username & bcrypt-hashed password), patient self-entered intake details, Receptionist checkup booking, Doctor vitals & diagnosis entry, Lab Technician test results, dynamic age calculation, and printable chronological visit reports.

---

## Project Structure

```text
health-checkup-system/
├── assets/
│   ├── css/
│   │   └── style.css          # Responsive clinical UI + print stylesheet
│   └── js/
│       └── validation.js      # Live DOB->age preview, vitals/form validation, dynamic test rows
├── config/
│   └── db.php                 # PDO MySQL connection configuration
├── includes/
│   ├── auth.php               # Session handling, CSRF tokens, RBAC matrix, shared helpers
│   ├── header.php             # Role-filtered sidebar navigation & topbar
│   └── footer.php             # Shared footer & script loader
├── index.php                  # Role-based login (staff & patient accounts) + demo switcher
├── register.php               # Patient self-registration (own username, bcrypt password & intake)
├── patient_profile.php        # Patient self-service portal to update phone & intake details
├── logout.php                 # Session teardown
├── dashboard.php              # Role-aware metrics, follow-ups, intake summary & quick actions
├── patients.php               # Staff patient registration/verification & quick search directory
├── checkups.php               # Receptionist checkup booking & Doctor vitals/diagnosis entry
├── test_results.php           # Multi-row lab test results entry linked to checkup_id
├── history.php                # Search by Name / Patient ID + intake details + timeline & Print
├── doctors.php                # Doctors directory & Admin doctor management
├── database.sql               # Normalized MySQL schema + sample seed records
├── start_website.bat          # 1-click Windows local launcher (MySQL 8.4 + PHP 8.3)
├── vercel.json                # Vercel static demo configuration
├── vercel-public/             # Interactive Vercel demo build
└── README.md                  # Setup & demonstration guide
```

---

## Database Schema (Normalized MySQL)

1. **`doctor`** (`doctor_id` PK, `name`, `specialization`, `email`)
2. **`patient`** (`patient_id` PK, `name`, `date_of_birth`, `gender`, `phone`, `username` UNIQUE, `password_hash`, `intake_notes`)
   - *Design Note:* `age` is **never stored redundantly**; it is computed dynamically using `TIMESTAMPDIFF(YEAR, date_of_birth, CURDATE())` in SQL and `DateTimeImmutable::diff()` in PHP, with a live JavaScript preview during registration.
3. **`checkup`** (`checkup_id` PK, `patient_id` FK → `patient`, `doctor_id` FK → `doctor`, `checkup_date`, `blood_pressure`, `weight_kg`, `diagnosis`, `next_visit_date`)
   - Receptionists can book checkups (initially `NULL` vitals/diagnosis), and Doctors complete/update vitals (`blood_pressure`, `weight_kg`), `diagnosis`, and `next_visit_date`.
4. **`test_result`** (`result_id` PK, `checkup_id` FK → `checkup`, `test_name`, `result_value`, `unit`)
5. **`users`** (`user_id` PK, `username`, `password_hash`, `full_name`, `role`, `linked_doctor_id`) — powers staff role-based authentication (`Admin`, `Receptionist`, `Doctor`, `Lab Technician`), while registered patients authenticate directly against `patient.username` + `patient.password_hash`.

---

## Step-by-Step Local Setup Guide

### Option A: Windows (XAMPP)

1. **Start XAMPP:** Open **XAMPP Control Panel** and start **Apache** and **MySQL**.
2. **Copy Project Files:** Copy this project folder into `C:\xampp\htdocs\health-report\`.
3. **Import `database.sql`:** Open `http://localhost/phpmyadmin`, go to **Import**, select `database.sql`, and run it.
4. **Launch:** Open `http://localhost/health-report/` in your browser.

### Option B: Windows (1-Click Local Launcher)
If PHP 8.3 & MySQL 8.4 are installed via the project setup, double-click `start_website.bat` to start MySQL, start PHP on `http://127.0.0.1:8080`, and open the app automatically.

### Option C: Linux / macOS (LAMP)
```bash
mysql -u root -p < database.sql
php -S localhost:8080
```
Open `http://localhost:8080`.

---

## Demo Accounts & Role-Based Access Control (RBAC)

All seeded demo accounts use the password: **`password`**  
New patients can also register their own unique username & password via **New Patient? Register** (`register.php`) on the login screen.

| Role | Username | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `password` | Full access to doctors, patients, checkups, lab results, and history |
| **Receptionist** | `reception` | `password` | Register/verify patients, view patient intake details, book checkups, view/print history |
| **Doctor** | `doctor` | `password` | View patient profiles & intake details, record vitals (`blood_pressure`, `weight_kg`), `diagnosis`, `next_visit_date`, review lab results |
| **Lab Technician** | `labtech` | `password` | View checkups, attach/delete multi-row lab test results (`test_name`, `result_value`, `unit`) |
| **Patient #1** | `patient` | `password` | Aarav Sharma (`PAT-1001`) — update own phone & `intake_notes`, view checkup history & upcoming follow-ups |
| **Patient #2** | `priya` | `password` | Priya Deshmukh (`PAT-1002`) — update own phone & `intake_notes`, view checkup history & follow-ups |
| **New Patient** | *(Self-Signup)* | *(Custom)* | Click **Register New Patient** on login screen to create a new `PAT-XXXX` account with custom login |
