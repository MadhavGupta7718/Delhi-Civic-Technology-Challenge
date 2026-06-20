# 🏛️ Delhi Chief Minister's Grievance & Complaint Management System

A full-stack MVP for managing citizen grievances across all 11 districts of Delhi. Built with **React + Tailwind CSS** frontend and **Node.js + Express + SQLite** backend.

---

## 📖 Project Description

### Problem Statement

Citizens in Delhi face significant challenges when reporting civic grievances — from broken roads and water supply issues to law enforcement concerns. The existing grievance redressal mechanisms often lack transparency, real-time tracking, and accountability, leaving citizens uncertain about the status of their complaints and departments unaware of systemic issues across districts.

### Solution

The **Delhi Chief Minister's Grievance & Complaint Management System** is a centralized, web-based platform that bridges the gap between citizens and government departments. It provides a streamlined digital workflow where citizens can file, track, and monitor their complaints in real-time, while government administrators and the Chief Minister's Office (CMO) gain full visibility into complaint resolution, departmental efficiency, and SLA compliance across all 11 districts of Delhi.

### Key Highlights

- **Three-Tier Role System** — Citizens, Department Admins, and CMO (Super Admin) each have dedicated dashboards tailored to their responsibilities
- **Intelligent Auto-Routing** — Complaints are automatically categorized and routed to the correct department (PWD, MCD, Delhi Police, or Utilities) based on the complaint category
- **SLA-Driven Accountability** — Every complaint has a priority-based SLA deadline (Critical: 24hrs, High: 3 days, Medium: 7 days, Low: 14 days) with real-time breach monitoring
- **Complete Audit Trail** — Every status change, reassignment, and priority update is logged with timestamps and user details for full transparency
- **Analytics & Reporting** — Interactive dashboards with district-wise hotspots, department efficiency metrics, category breakdowns, and exportable CSV reports
- **OTP-Based Citizen Authentication** — Secure, mobile-number-based login for citizens (mock OTP for MVP)
- **Real-Time Complaint Tracking** — Citizens can track any complaint using its unique ID (e.g., `DEL-2026-00001`) without logging in

### Target Users

| User Role | Description |
|-----------|-------------|
| **Citizens** | Residents of Delhi who wish to file and track grievances related to civic infrastructure, public services, law enforcement, or utilities |
| **Department Admins** | Government officials from PWD, MCD, Delhi Police, and Utilities departments responsible for resolving assigned complaints |
| **CMO (Chief Minister's Office)** | Super administrators with complete oversight — manage admins, monitor all departments, track SLA compliance, and generate accountability reports |

### MVP Scope

This is a **Minimum Viable Product (MVP)** built to demonstrate the core grievance management workflow. It uses **SQLite** as a local file-based database for zero-configuration setup and rapid prototyping. For production deployment with multi-user concurrent access, the system is designed to be easily migrated to a centralized database like **MySQL** or **PostgreSQL**.

---

## 🚀 Quick Start

### Prerequisites
- **Node.js** 18+ installed
- **npm** 9+

### 1. Install & Start Backend

```bash
cd backend
npm install
npm start
```

The backend starts on **http://localhost:5000** with auto-seeding of the database.

### 2. Install & Start Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend starts on **http://localhost:3000** with API proxy to the backend.

---

## 🔐 Login Credentials

### CMO (Super Admin)
| Field | Value |
|-------|-------|
| Email | `cmo@delhi.gov.in` |
| Password | `cmo@delhi2026` |

### Department Admins
| Department | Email | Password |
|-----------|-------|----------|
| Public Works (PWD) | `admin.pwd@delhi.gov.in` | `admin@pwd2026` |
| Municipal Corp (MCD) | `admin.mcd@delhi.gov.in` | `admin@mcd2026` |
| Delhi Police | `admin.police@delhi.gov.in` | `admin@police2026` |
| Utilities (DJB/BSES) | `admin.utilities@delhi.gov.in` | `admin@util2026` |

### Citizen Login
- Enter any name + mobile number
- OTP is always **`123456`** (mock)

---

## 📋 Features

### 🏠 Citizen Portal
- **File Grievance**: Submit complaints with category, district, description, and optional image
- **Track Grievance**: Enter complaint ID (e.g., `DEL-2026-00001`) to check real-time status
- **My Complaints**: View all your filed complaints and their timeline

### 👨‍💼 Admin Dashboard
- **Complaints Feed**: View all incoming complaints with search, filters, and sorting
- **Complaint Detail**: Update status, add remarks, view audit trail
- **Analytics**: Charts showing status distribution, SLA compliance, district hotspots

### 🏛️ CMO Dashboard (Super Admin)
- **Master Overview**: All complaints across all departments
- **Manage Admins**: Create, edit, deactivate department admins
- **Full Analytics**: Department efficiency, SLA compliance, district breakdown
- **Reports**: Export CSV, print accountability reports

---

## 🏗️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19 + Vite + Tailwind CSS v4 |
| Charts | Recharts |
| Icons | Lucide React |
| Routing | React Router v7 |
| HTTP Client | Axios |
| Backend | Node.js + Express 5 |
| Database | SQLite (via better-sqlite3) |
| Auth | JWT + bcrypt |
| File Upload | Multer |

---

## 📁 Project Structure

```
CMO2/
├── backend/
│   ├── server.js              # Express app entry point
│   ├── config/db.js           # SQLite connection
│   ├── middleware/
│   │   ├── auth.js            # JWT verification
│   │   └── rbac.js            # Role-based access control
│   ├── routes/
│   │   ├── auth.js            # Login, OTP endpoints
│   │   ├── complaints.js      # Complaint CRUD
│   │   ├── admins.js          # Admin management
│   │   ├── analytics.js       # Analytics data
│   │   └── reports.js         # Report export
│   ├── models/schema.js       # DB schema & initialization
│   ├── seed/seed.js           # Seed data (20 complaints, districts, etc.)
│   └── data/                  # SQLite database file
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx            # Router + layouts
│   │   ├── contexts/          # AuthContext (JWT state)
│   │   ├── components/        # UI components, layout
│   │   ├── pages/             # All pages organized by role
│   │   │   ├── auth/          # Login pages
│   │   │   ├── citizen/       # Citizen portal pages
│   │   │   ├── admin/         # Admin dashboard pages
│   │   │   └── cmo/           # CMO-only pages
│   │   ├── services/api.js    # Axios instance with JWT
│   │   └── utils/             # Constants, helpers
│   └── vite.config.js         # Vite config with API proxy
│
└── README.md
```

---

## 🔄 Complaint Lifecycle

```
Citizen files complaint
       ↓
   [PENDING] → Auto-routed to department by category
       ↓
   [ASSIGNED] → Admin picks it up
       ↓
  [IN PROGRESS] → Admin working on it
       ↓
   [RESOLVED] → Admin marks resolution
       ↓
    [CLOSED] → Final state
```

**SLA Deadlines:**
- Critical: 24 hours
- High: 3 days
- Medium: 7 days
- Low: 14 days

---

## 📊 Seed Data

The database auto-seeds with:
- **4 departments** with auto-routing rules
- **11 Delhi districts** (Central, East, New Delhi, North, etc.)
- **1 CMO account** + **4 department admins**
- **8 citizens** with **20 realistic complaints**
- Complaints spread across all categories, priorities, and statuses

---

## 🛠️ Development

```bash
# Backend (auto-restarts on changes)
cd backend && npm start

# Frontend (HMR enabled)
cd frontend && npm run dev

# Build for production
cd frontend && npm run build
```

---

## 📝 License

Built for the Delhi Civic Technology Challenge.
