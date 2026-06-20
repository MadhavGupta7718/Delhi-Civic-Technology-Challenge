const express = require('express');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');
const { authenticateToken } = require('../middleware/auth');
const { requireCMO } = require('../middleware/rbac');

const router = express.Router();

// All routes require CMO authentication
router.use(authenticateToken, requireCMO);

// ─── LIST ALL ADMINS ─────────────────────────────────────
router.get('/', (req, res) => {
  try {
    const admins = db.prepare(`
      SELECT u.id, u.name, u.email, u.phone, u.role, u.is_active, u.created_at,
        d.name as department_name, d.code as department_code, d.id as department_id,
        (SELECT COUNT(*) FROM complaints WHERE assigned_admin_id = u.id) as total_complaints,
        (SELECT COUNT(*) FROM complaints WHERE assigned_admin_id = u.id AND status = 'resolved') as resolved_complaints
      FROM users u
      LEFT JOIN departments d ON u.department_id = d.id
      WHERE u.role = 'admin'
      ORDER BY u.created_at DESC
    `).all();

    res.json({ data: admins });
  } catch (err) {
    console.error('List admins error:', err);
    res.status(500).json({ error: 'Failed to fetch admins.' });
  }
});

// ─── CREATE NEW ADMIN ────────────────────────────────────
router.post('/', (req, res) => {
  try {
    const { name, email, password, department_id, phone } = req.body;

    if (!name || !email || !password || !department_id) {
      return res.status(400).json({ error: 'Name, email, password, and department are required.' });
    }

    // Check for duplicate email
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase().trim());
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    // Validate department exists
    const dept = db.prepare('SELECT id FROM departments WHERE id = ?').get(department_id);
    if (!dept) {
      return res.status(400).json({ error: 'Invalid department.' });
    }

    const id = uuidv4();
    const passwordHash = bcrypt.hashSync(password, 10);

    db.prepare(`
      INSERT INTO users (id, name, email, password_hash, role, department_id, phone)
      VALUES (?, ?, ?, ?, 'admin', ?, ?)
    `).run(id, name, email.toLowerCase().trim(), passwordHash, department_id, phone || null);

    res.status(201).json({
      message: 'Admin account created successfully.',
      admin: { id, name, email, department_id, phone }
    });
  } catch (err) {
    console.error('Create admin error:', err);
    res.status(500).json({ error: 'Failed to create admin.' });
  }
});

// ─── UPDATE ADMIN ────────────────────────────────────────
router.put('/:id', (req, res) => {
  try {
    const { name, email, password, department_id, phone, is_active } = req.body;
    const adminId = req.params.id;

    const admin = db.prepare('SELECT * FROM users WHERE id = ? AND role = ?').get(adminId, 'admin');
    if (!admin) return res.status(404).json({ error: 'Admin not found.' });

    // Check email uniqueness if changing
    if (email && email !== admin.email) {
      const existing = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').get(email.toLowerCase().trim(), adminId);
      if (existing) return res.status(409).json({ error: 'Email already in use.' });
    }

    const updates = {
      name: name || admin.name,
      email: email ? email.toLowerCase().trim() : admin.email,
      department_id: department_id || admin.department_id,
      phone: phone !== undefined ? phone : admin.phone,
      is_active: is_active !== undefined ? (is_active ? 1 : 0) : admin.is_active,
      updated_at: new Date().toISOString(),
    };

    if (password) {
      updates.password_hash = bcrypt.hashSync(password, 10);
      db.prepare(`
        UPDATE users SET name = ?, email = ?, password_hash = ?, department_id = ?, phone = ?, is_active = ?, updated_at = ?
        WHERE id = ?
      `).run(updates.name, updates.email, updates.password_hash, updates.department_id, updates.phone, updates.is_active, updates.updated_at, adminId);
    } else {
      db.prepare(`
        UPDATE users SET name = ?, email = ?, department_id = ?, phone = ?, is_active = ?, updated_at = ?
        WHERE id = ?
      `).run(updates.name, updates.email, updates.department_id, updates.phone, updates.is_active, updates.updated_at, adminId);
    }

    res.json({ message: 'Admin updated successfully.' });
  } catch (err) {
    console.error('Update admin error:', err);
    res.status(500).json({ error: 'Failed to update admin.' });
  }
});

// ─── DEACTIVATE ADMIN ────────────────────────────────────
router.delete('/:id', (req, res) => {
  try {
    const admin = db.prepare('SELECT * FROM users WHERE id = ? AND role = ?').get(req.params.id, 'admin');
    if (!admin) return res.status(404).json({ error: 'Admin not found.' });

    db.prepare('UPDATE users SET is_active = 0, updated_at = ? WHERE id = ?')
      .run(new Date().toISOString(), req.params.id);

    res.json({ message: 'Admin deactivated successfully.' });
  } catch (err) {
    console.error('Deactivate admin error:', err);
    res.status(500).json({ error: 'Failed to deactivate admin.' });
  }
});

module.exports = router;
