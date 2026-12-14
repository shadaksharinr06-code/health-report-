# Health Checkup Record Management System (MediCare EHR)

> **Course / Project:** SEPM AAT-2  
> **USN:** `1MJ24CD044`  
> **Tech Stack:** HTML5, CSS3, Vanilla JavaScript, PHP 8+ (PDO), MySQL 8 / MariaDB

A clean, responsive, role-based **Health Checkup Record Management System** designed to run out of the box on **XAMPP** or **LAMP**. It normalizes clinical data across `doctor`, `patient`, `checkup`, and `test_result` tables, dynamically computes patient age from `date_of_birth`, enforces client-side and server-side validation, and supports printable chronological visit reports.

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
│   ├── auth.php               # Session handling, CSRF tokens, RBAC matrix, age helper
│   ├── header.php             # Role-filtered sidebar navigation & topbar
│   └── footer.php             # Shared footer & script loader
├── index.php                  # Role-based login screen + 1-click demo role switcher
├── logout.php                 # Session teardown
├── dashboard.php              # Role-aware metrics, follow-ups, and quick actions
├── patients.php               # Patient registration (live age preview) & directory
├── checkups.php               # Checkup, vitals, diagnosis & follow-up entry
├── test_results.php           # Multi-row lab test results entry linked to checkup_id
├── history.php                # Search by Name / Patient ID + chronological timeline & Print
├── doctors.php                # Doctors directory & Admin doctor management
├── database.sql               # Normalized MySQL schema + sample seed records
└── README.md                  # Setup & demonstration guide
```

---

## Database Schema (Normalized MySQL)

1. **`doctor`** (`doctor_id` PK, `name`, `specialization`, `email`)
2. **`patient`** (`patient_id` PK, `name`, `date_of_birth`, `gender`, `phone`)
   - *Design Note:* `age` is **never stored redundantly**; it is computed dynamically using `TIMESTAMPDIFF(YEAR, date_of_birth, CURDATE())` in SQL and `DateTimeImmutable::diff()` in PHP, with a live JavaScript preview during registration.
3. **`checkup`** (`checkup_id` PK, `patient_id` FK → `patient`, `doctor_id` FK → `doctor`, `checkup_date`, `blood_pressure`, `weight_kg`, `diagnosis`, `next_visit_date`)
4. **`test_result`** (`result_id` PK, `checkup_id` FK → `checkup`, `test_name`, `result_value`, `unit`)
5. **`users`** (`user_id` PK, `username`, `password_hash`, `full_name`, `role`, `linked_doctor_id`, `linked_patient_id`) — powers role-based authentication.

---

## Step-by-Step Local Setup Guide

### Option A: Windows (XAMPP)

1. **Install & Start XAMPP**
   - Open **XAMPP Control Panel**.
   - Start **Apache** and **MySQL**.
2. **Copy Project Files**
   - Copy this entire project folder into `C:\xampp\htdocs\health-report\` (or any folder name under `htdocs`).
3. **Import `database.sql`**
   - Open `http://localhost/phpmyadmin` in your browser.
   - Click **Import** → **Choose File** → select `database.sql` → click **Import** (or **Go**).
   - This automatically creates the `health_checkup_db` database, all 5 tables, foreign keys, sample patients/doctors/checkups/test results, and demo user accounts.
4. **Verify Database Credentials (`config/db.php`)**
   - Default XAMPP MySQL settings (`host: 127.0.0.1`, `user: root`, `password: ""`, `database: health_checkup_db`) already match `config/db.php`.
   - Update `DB_USER` / `DB_PASS` in `config/db.php` only if your MySQL root user has a password.
5. **Launch the Application**
   - Open `http://localhost/health-report/` in your browser.

### Option B: Linux / macOS (LAMP)

1. Ensure PHP (`>= 8.0` with `pdo_mysql`) and MySQL/MariaDB are installed and running.
2. Import the database via terminal:
   ```bash
   mysql -u root -p < database.sql
   ```
3. Either copy the folder to `/var/www/html/health-report` or run PHP's built-in development server directly inside the project directory:
   ```bash
   php -S localhost:8080
   ```
4. Open `http://localhost:8080` in your browser.

---

## Demo Accounts & Role-Based Access Control (RBAC)

All seeded demo accounts use the password: **`password`**  
You can also use the **Quick Demo Role Switcher** cards directly on the login screen (`index.php`) for 1-click sign-in during a live presentation.

| Role | Username | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `password` | Full access to dashboard, doctors, patients, checkups, lab results, and history |
| **Receptionist** | `reception` | `password` | Register/edit patients, view upcoming follow-ups, search/print history |
| **Doctor** | `doctor` | `password` | View patients, log/edit checkups, vitals, diagnosis & follow-ups, view lab results & history |
| **Lab Technician** | `labtech` | `password` | View checkups, enter/delete multi-row lab test results, view history |
| **Patient** | `patient` | `password` | Scoped read-only dashboard & personal chronological checkup history (`PAT-1001` Aarav Sharma) |

---

## Key Features & Validation Highlights

- **Live Age Preview & Dynamic SQL Age:** Typing a Date of Birth in `patients.php` immediately previews age in JavaScript; database queries compute age via `TIMESTAMPDIFF`.
- **Client-Side + Server-Side Validation (`assets/js/validation.js`):**
  - Patient ID format (`PAT-XXXX`), 10–15 digit phone numbers, valid non-future DOB.
  - Blood pressure format (`Systolic/Diastolic`, e.g., `120/80`) with realistic clinical bounds (`60–260 / 35–160 mmHg`, systolic > diastolic).
  - Positive weight (`0.5–350 kg`), non-future checkup dates, and `next_visit_date >= checkup_date`.
- **Multi-Row Lab Results:** Add multiple diagnostic tests (`test_name`, `result_value`, `unit`) in a single atomic transaction linked to a `checkup_id`.
- **Printable Clinical Report:** Search any patient by name or ID in `history.php` and click **Print Report** for a clean print layout (`@media print`).
