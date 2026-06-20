const express = require('express');
const { v4: uuidv4 } = require('uuid');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../config/db');
const { authenticateToken } = require('../middleware/auth');
const { requireCitizen, requireAdminOrCMO, requireCMO } = require('../middleware/rbac');

const router = express.Router();

// Configure Multer for image uploads
const uploadsDir = path.resolve(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${Math.round(Math.random()*1000)}${path.extname(file.originalname)}`),
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

// ─── FILE A NEW COMPLAINT ────────────────────────────────
router.post('/', authenticateToken, requireCitizen, upload.single('image'), (req, res) => {
  try {
    const { category, district_id, description, priority } = req.body;

    if (!category || !district_id || !description) {
      return res.status(400).json({ error: 'Category, district, and description are required.' });
    }

    const validCategories = ['Civic Infrastructure', 'Public Services', 'Law Enforcement', 'Utilities'];
    if (!validCategories.includes(category)) {
      return res.status(400).json({ error: 'Invalid category.' });
    }

    // Auto-route to department based on category
    const mapping = db.prepare('SELECT department_id FROM category_department_map WHERE category = ?').get(category);
    const departmentId = mapping ? mapping.department_id : null;

    // Auto-assign to an admin from that department
    let assignedAdminId = null;
    if (departmentId) {
      const admin = db.prepare('SELECT id FROM users WHERE department_id = ? AND role = ? AND is_active = 1 LIMIT 1')
        .get(departmentId, 'admin');
      if (admin) assignedAdminId = admin.id;
    }

    // Generate complaint number — use MAX to get highest existing number
    const maxResult = db.prepare("SELECT MAX(CAST(SUBSTR(complaint_number, 10) AS INTEGER)) as max_num FROM complaints WHERE complaint_number LIKE 'DEL-%'").get();
    const nextNum = (maxResult?.max_num || 0) + 1;
    const complaintNumber = `DEL-${new Date().getFullYear()}-${String(nextNum).padStart(5, '0')}`;

    const complaintPriority = priority || 'medium';

    // Calculate SLA deadline
    const slaHours = { critical: 24, high: 72, medium: 168, low: 336 };
    const slaDeadline = new Date(Date.now() + slaHours[complaintPriority] * 3600 * 1000).toISOString();

    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;
    const id = uuidv4();
    const status = assignedAdminId ? 'assigned' : 'pending';

    db.prepare(`
      INSERT INTO complaints (id, complaint_number, citizen_id, district_id, department_id, assigned_admin_id,
        category, priority, status, description, image_url, sla_deadline, admin_remarks)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, complaintNumber, req.user.id, district_id, departmentId, assignedAdminId,
      category, complaintPriority, status, description, imageUrl, slaDeadline,
      assignedAdminId ? 'Auto-assigned to department' : null);

    // Audit log
    db.prepare(`
      INSERT INTO audit_logs (id, complaint_id, changed_by, changed_by_role, old_status, new_status, remarks, action_type)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(uuidv4(), id, req.user.id, 'citizen', null, status, 'Complaint filed', 'filed');

    res.status(201).json({
      message: 'Complaint registered successfully!',
      complaint: {
        id,
        complaint_number: complaintNumber,
        status,
        priority: complaintPriority,
        sla_deadline: slaDeadline,
      }
    });
  } catch (err) {
    console.error('Create complaint error:', err);
    res.status(500).json({ error: 'Failed to submit complaint.' });
  }
});

// ─── GET ALL COMPLAINTS (Admin/CMO) ──────────────────────
router.get('/', authenticateToken, requireAdminOrCMO, (req, res) => {
  try {
    const { status, category, district_id, priority, search, page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    let where = 'WHERE 1=1';
    const params = [];

    // Admins only see their department's complaints
    if (req.user.role === 'admin' && req.user.department_id) {
      where += ' AND c.department_id = ?';
      params.push(req.user.department_id);
    }

    if (status) { where += ' AND c.status = ?'; params.push(status); }
    if (category) { where += ' AND c.category = ?'; params.push(category); }
    if (district_id) { where += ' AND c.district_id = ?'; params.push(district_id); }
    if (priority) { where += ' AND c.priority = ?'; params.push(priority); }
    if (search) {
      where += ' AND (c.complaint_number LIKE ? OR c.description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    const total = db.prepare(`SELECT COUNT(*) as count FROM complaints c ${where}`).get(...params).count;

    const complaints = db.prepare(`
      SELECT c.*, 
        ci.name as citizen_name, ci.mobile as citizen_mobile,
        d.name as district_name,
        dept.name as department_name, dept.code as department_code,
        u.name as assigned_admin_name
      FROM complaints c
      LEFT JOIN citizens ci ON c.citizen_id = ci.id
      LEFT JOIN districts d ON c.district_id = d.id
      LEFT JOIN departments dept ON c.department_id = dept.id
      LEFT JOIN users u ON c.assigned_admin_id = u.id
      ${where}
      ORDER BY 
        CASE c.priority WHEN 'critical' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 WHEN 'low' THEN 3 END,
        c.created_at DESC
      LIMIT ? OFFSET ?
    `).all(...params, parseInt(limit), parseInt(offset));

    res.json({ data: complaints, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    console.error('Get complaints error:', err);
    res.status(500).json({ error: 'Failed to fetch complaints.' });
  }
});

// ─── TRACK BY COMPLAINT NUMBER (Public / Citizen) ────────
router.get('/track/:complaintNumber', (req, res) => {
  try {
    const complaint = db.prepare(`
      SELECT c.complaint_number, c.category, c.priority, c.status, c.description, 
        c.admin_remarks, c.created_at, c.updated_at, c.resolved_at, c.sla_deadline,
        d.name as district_name, dept.name as department_name
      FROM complaints c
      LEFT JOIN districts d ON c.district_id = d.id
      LEFT JOIN departments dept ON c.department_id = dept.id
      WHERE c.complaint_number = ?
    `).get(req.params.complaintNumber);

    if (!complaint) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }

    // Get timeline (audit logs)
    const timeline = db.prepare(`
      SELECT al.*, 
        CASE 
          WHEN al.changed_by_role = 'citizen' THEN ci.name 
          ELSE u.name 
        END as changed_by_name
      FROM audit_logs al
      LEFT JOIN users u ON al.changed_by = u.id AND al.changed_by_role != 'citizen'
      LEFT JOIN citizens ci ON al.changed_by = ci.id AND al.changed_by_role = 'citizen'
      WHERE al.complaint_id = (SELECT id FROM complaints WHERE complaint_number = ?)
      ORDER BY al.created_at ASC
    `).all(req.params.complaintNumber);

    res.json({ complaint, timeline });
  } catch (err) {
    console.error('Track complaint error:', err);
    res.status(500).json({ error: 'Failed to track complaint.' });
  }
});

// ─── GET CITIZEN'S OWN COMPLAINTS ────────────────────────
router.get('/my', authenticateToken, requireCitizen, (req, res) => {
  try {
    const complaints = db.prepare(`
      SELECT c.*, d.name as district_name, dept.name as department_name
      FROM complaints c
      LEFT JOIN districts d ON c.district_id = d.id
      LEFT JOIN departments dept ON c.department_id = dept.id
      WHERE c.citizen_id = ?
      ORDER BY c.created_at DESC
    `).all(req.user.id);

    res.json({ data: complaints });
  } catch (err) {
    console.error('My complaints error:', err);
    res.status(500).json({ error: 'Failed to fetch complaints.' });
  }
});

// ─── GET SINGLE COMPLAINT ────────────────────────────────
router.get('/:id', authenticateToken, (req, res) => {
  try {
    const complaint = db.prepare(`
      SELECT c.*, 
        ci.name as citizen_name, ci.mobile as citizen_mobile,
        d.name as district_name,
        dept.name as department_name, dept.code as department_code,
        u.name as assigned_admin_name
      FROM complaints c
      LEFT JOIN citizens ci ON c.citizen_id = ci.id
      LEFT JOIN districts d ON c.district_id = d.id
      LEFT JOIN departments dept ON c.department_id = dept.id
      LEFT JOIN users u ON c.assigned_admin_id = u.id
      WHERE c.id = ?
    `).get(req.params.id);

    if (!complaint) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }

    // Get timeline
    const timeline = db.prepare(`
      SELECT al.*, 
        CASE 
          WHEN al.changed_by_role = 'citizen' THEN ci.name 
          ELSE u.name 
        END as changed_by_name
      FROM audit_logs al
      LEFT JOIN users u ON al.changed_by = u.id AND al.changed_by_role != 'citizen'
      LEFT JOIN citizens ci ON al.changed_by = ci.id AND al.changed_by_role = 'citizen'
      WHERE al.complaint_id = ?
      ORDER BY al.created_at ASC
    `).all(req.params.id);

    res.json({ complaint, timeline });
  } catch (err) {
    console.error('Get complaint error:', err);
    res.status(500).json({ error: 'Failed to fetch complaint.' });
  }
});

// ─── UPDATE STATUS ───────────────────────────────────────
router.put('/:id/status', authenticateToken, requireAdminOrCMO, (req, res) => {
  try {
    const { status, remarks } = req.body;
    const validStatuses = ['pending', 'assigned', 'in_progress', 'resolved', 'closed', 'rejected'];

    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Valid status is required.' });
    }

    const complaint = db.prepare('SELECT * FROM complaints WHERE id = ?').get(req.params.id);
    if (!complaint) return res.status(404).json({ error: 'Complaint not found.' });

    const updateData = {
      status,
      admin_remarks: remarks || complaint.admin_remarks,
      updated_at: new Date().toISOString(),
      resolved_at: status === 'resolved' ? new Date().toISOString() : complaint.resolved_at,
    };

    db.prepare(`
      UPDATE complaints SET status = ?, admin_remarks = ?, updated_at = ?, resolved_at = ? WHERE id = ?
    `).run(updateData.status, updateData.admin_remarks, updateData.updated_at, updateData.resolved_at, req.params.id);

    // Audit log
    db.prepare(`
      INSERT INTO audit_logs (id, complaint_id, changed_by, changed_by_role, old_status, new_status, remarks, action_type)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(uuidv4(), req.params.id, req.user.id, req.user.role, complaint.status, status, remarks || '', 'status_change');

    res.json({ message: 'Status updated successfully.' });
  } catch (err) {
    console.error('Update status error:', err);
    res.status(500).json({ error: 'Failed to update status.' });
  }
});

// ─── REASSIGN COMPLAINT ──────────────────────────────────
router.put('/:id/assign', authenticateToken, requireAdminOrCMO, (req, res) => {
  try {
    const { admin_id, department_id } = req.body;

    const complaint = db.prepare('SELECT * FROM complaints WHERE id = ?').get(req.params.id);
    if (!complaint) return res.status(404).json({ error: 'Complaint not found.' });

    let newAdminId = admin_id;
    let newDeptId = department_id || complaint.department_id;

    // If only department given, find first admin
    if (!newAdminId && newDeptId) {
      const admin = db.prepare('SELECT id FROM users WHERE department_id = ? AND role = ? AND is_active = 1 LIMIT 1')
        .get(newDeptId, 'admin');
      newAdminId = admin ? admin.id : null;
    }

    db.prepare(`
      UPDATE complaints SET assigned_admin_id = ?, department_id = ?, status = 'assigned', updated_at = ? WHERE id = ?
    `).run(newAdminId, newDeptId, new Date().toISOString(), req.params.id);

    const adminName = newAdminId
      ? db.prepare('SELECT name FROM users WHERE id = ?').get(newAdminId)?.name
      : 'Unassigned';

    db.prepare(`
      INSERT INTO audit_logs (id, complaint_id, changed_by, changed_by_role, old_status, new_status, remarks, action_type)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(uuidv4(), req.params.id, req.user.id, req.user.role, complaint.status, 'assigned',
      `Reassigned to ${adminName}`, 'reassignment');

    res.json({ message: 'Complaint reassigned successfully.' });
  } catch (err) {
    console.error('Reassign error:', err);
    res.status(500).json({ error: 'Failed to reassign complaint.' });
  }
});

// ─── UPDATE PRIORITY ─────────────────────────────────────
router.put('/:id/priority', authenticateToken, requireAdminOrCMO, (req, res) => {
  try {
    const { priority } = req.body;
    const validPriorities = ['low', 'medium', 'high', 'critical'];

    if (!priority || !validPriorities.includes(priority)) {
      return res.status(400).json({ error: 'Valid priority is required.' });
    }

    const complaint = db.prepare('SELECT * FROM complaints WHERE id = ?').get(req.params.id);
    if (!complaint) return res.status(404).json({ error: 'Complaint not found.' });

    // Recalculate SLA
    const slaHours = { critical: 24, high: 72, medium: 168, low: 336 };
    const slaDeadline = new Date(new Date(complaint.created_at).getTime() + slaHours[priority] * 3600 * 1000).toISOString();

    db.prepare('UPDATE complaints SET priority = ?, sla_deadline = ?, updated_at = ? WHERE id = ?')
      .run(priority, slaDeadline, new Date().toISOString(), req.params.id);

    db.prepare(`
      INSERT INTO audit_logs (id, complaint_id, changed_by, changed_by_role, old_priority, new_priority, remarks, action_type)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(uuidv4(), req.params.id, req.user.id, req.user.role, complaint.priority, priority,
      `Priority changed from ${complaint.priority} to ${priority}`, 'priority_change');

    res.json({ message: 'Priority updated successfully.' });
  } catch (err) {
    console.error('Update priority error:', err);
    res.status(500).json({ error: 'Failed to update priority.' });
  }
});

module.exports = router;
