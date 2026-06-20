const db = require('../config/db');

function initializeDatabase() {
  // Departments
  db.exec(`
    CREATE TABLE IF NOT EXISTS departments (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      code TEXT NOT NULL UNIQUE,
      description TEXT,
      contact_email TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Districts
  db.exec(`
    CREATE TABLE IF NOT EXISTS districts (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      code TEXT NOT NULL UNIQUE
    )
  `);

  // Users (CMO + Admins)
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('cmo', 'admin')),
      department_id TEXT,
      is_active INTEGER DEFAULT 1,
      phone TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (department_id) REFERENCES departments(id)
    )
  `);

  // Citizens
  db.exec(`
    CREATE TABLE IF NOT EXISTS citizens (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      mobile TEXT NOT NULL UNIQUE,
      is_verified INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Category-Department mapping
  db.exec(`
    CREATE TABLE IF NOT EXISTS category_department_map (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      department_id TEXT NOT NULL,
      FOREIGN KEY (department_id) REFERENCES departments(id)
    )
  `);

  // Complaints
  db.exec(`
    CREATE TABLE IF NOT EXISTS complaints (
      id TEXT PRIMARY KEY,
      complaint_number TEXT NOT NULL UNIQUE,
      citizen_id TEXT NOT NULL,
      district_id TEXT NOT NULL,
      department_id TEXT,
      assigned_admin_id TEXT,
      category TEXT NOT NULL CHECK(category IN ('Civic Infrastructure', 'Public Services', 'Law Enforcement', 'Utilities')),
      priority TEXT DEFAULT 'medium' CHECK(priority IN ('low', 'medium', 'high', 'critical')),
      status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'assigned', 'in_progress', 'resolved', 'closed', 'rejected')),
      description TEXT NOT NULL,
      image_url TEXT,
      admin_remarks TEXT,
      sla_deadline DATETIME,
      resolved_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (citizen_id) REFERENCES citizens(id),
      FOREIGN KEY (district_id) REFERENCES districts(id),
      FOREIGN KEY (department_id) REFERENCES departments(id),
      FOREIGN KEY (assigned_admin_id) REFERENCES users(id)
    )
  `);

  // Audit Logs
  db.exec(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      complaint_id TEXT NOT NULL,
      changed_by TEXT NOT NULL,
      changed_by_role TEXT NOT NULL,
      old_status TEXT,
      new_status TEXT,
      old_priority TEXT,
      new_priority TEXT,
      remarks TEXT,
      action_type TEXT NOT NULL DEFAULT 'status_change',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (complaint_id) REFERENCES complaints(id)
    )
  `);

  // OTP Tokens
  db.exec(`
    CREATE TABLE IF NOT EXISTS otp_tokens (
      id TEXT PRIMARY KEY,
      mobile TEXT NOT NULL,
      otp_code TEXT NOT NULL,
      is_used INTEGER DEFAULT 0,
      expires_at DATETIME NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Indexes for performance
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);
    CREATE INDEX IF NOT EXISTS idx_complaints_district ON complaints(district_id);
    CREATE INDEX IF NOT EXISTS idx_complaints_department ON complaints(department_id);
    CREATE INDEX IF NOT EXISTS idx_complaints_citizen ON complaints(citizen_id);
    CREATE INDEX IF NOT EXISTS idx_complaints_number ON complaints(complaint_number);
    CREATE INDEX IF NOT EXISTS idx_complaints_sla ON complaints(sla_deadline);
    CREATE INDEX IF NOT EXISTS idx_audit_complaint ON audit_logs(complaint_id);
    CREATE INDEX IF NOT EXISTS idx_otp_mobile ON otp_tokens(mobile);
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    CREATE INDEX IF NOT EXISTS idx_citizens_mobile ON citizens(mobile);
  `);

  console.log('✅ Database schema initialized successfully.');
}

module.exports = { initializeDatabase };
