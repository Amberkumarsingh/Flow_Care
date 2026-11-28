# 🏥 Hospital Queue Management System (HQMS)

A modern, responsive, and role-secured **Hospital Queue Management System** built to streamline outpatient clinic flow, reduce waiting room congestion, and provide real-time token and consultation tracking for hospital staff.

![Status](https://img.shields.io/badge/Status-Active-0d9488?style=for-the-badge)
![Security](https://img.shields.io/badge/Auth-RBAC%20%26%20Session%20Secured-1e3a8a?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)

---

## ✨ Key Features

### 🔐 Authentication & Role-Based Access Control (RBAC)
- **Secure Authentication:** Email/password login with password visibility toggle, input validation, rate-limit protection against repeated failed attempts, and persistent session management.
- **Protected Routing:** Unauthenticated users and unauthorized roles are automatically redirected from restricted URLs with clear access-denied feedback.
- **Role-Specific Dashboards:**
  - **Admin:** Full system overview, department & doctor management, patient & queue control, system analytics/reports, and audit log monitoring.
  - **Doctor:** View personal assigned patient queue, call next token, start/complete consultations, and update patient consultation statuses in real time.
  - **Receptionist:** Register new patients, generate department/doctor-specific queue tokens, manage appointments, and monitor live queue boards.

### 📋 Queue & Patient Workflow
- **Automated Token Generation:** Instant queue token assignment categorized by department and consulting physician.
- **Real-Time Status Tracking:** Live progression across `Waiting` → `In Consultation` → `Completed` / `Skipped`.
- **Audit Logging:** Immutable activity trail recording logins, logouts, patient registrations, token generations, consultation updates, and admin configuration changes.

### 🎨 Clean Clinical UI
- Designed with a high-contrast **Navy Blue, Teal, and White** healthcare palette.
- Responsive collapsible sidebar navigation with active user profile badge, role indicator, and one-click secure logout.

---

## 🛠️ Tech Stack

- **Frontend:** HTML5, CSS3 / Tailwind CSS, JavaScript (ES6+) / React *(Update to match your exact stack)*
- **Routing & State:** React Router / Context API *(Update if using Vanilla JS or Next.js)*
- **Authentication & Backend:** Supabase Auth & PostgreSQL (with Row-Level Security policies)
- **Icons:** Lucide Icons / Font Awesome

---

## 📁 Project Structure

```text
hospital-queue-management/
├── public/                 # Static assets and favicon
├── src/
│   ├── components/         # Reusable UI components (Sidebar, Navbar, ProtectedRoute, TokenCard)
│   ├── context/            # AuthContext & Queue state management
│   ├── pages/
│   │   ├── Login.jsx       # Secure authentication & demo role switcher
│   │   ├── Dashboard.jsx   # Role-adaptive overview & live metrics
│   │   ├── Patients.jsx    # Patient registration & records
│   │   ├── Queue.jsx       # Live token board & consultation controls
│   │   ├── Doctors.jsx     # Doctor & department directory (Admin)
│   │   └── AuditLogs.jsx   # Security & activity audit trail (Admin)
│   ├── services/           # Supabase client & API helpers
│   ├── App.jsx             # Route definitions & role guards
│   └── main.jsx            # Application entry point
├── .env.example            # Environment variable template
├── package.json
└── README.md
