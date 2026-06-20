const express = require('express');
const db = require('../config/db');
const { authenticateToken } = require('../middleware/auth');
const { requireAdminOrCMO } = require('../middleware/rbac');

const router = express.Router();

router.use(authenticateToken, requireAdminOrCMO);

// ─── EXPORT CSV ──────────────────────────────────────────
router.get('/export', (req, res) => {
  try {
    let deptFilter = '';
    const params = [];
    if (req.user.role === 'admin' && req.user.department_id) {
      deptFilter = ' WHERE c.department_id = ?';
      params.push(req.user.department_id);
    }

    const complaints = db.prepare(`
      SELECT 
        c.complaint_number as "Complaint ID",
        c.category as "Category",
        c.priority as "Priority",
        c.status as "Status",
        c.description as "Description",
        ci.name as "Citizen Name",
        ci.mobile as "Citizen Mobile",
        d.name as "District",
        dept.name as "Department",
        u.name as "Assigned Admin",
        c.admin_remarks as "Admin Remarks",
        c.created_at as "Filed On",
        c.updated_at as "Last Updated",
        c.resolved_at as "Resolved On",
        c.sla_deadline as "SLA Deadline",
        CASE WHEN c.sla_deadline < datetime('now') AND c.status NOT IN ('resolved','closed','rejected') THEN 'BREACHED' ELSE 'OK' END as "SLA Status"
      FROM complaints c
      LEFT JOIN citizens ci ON c.citizen_id = ci.id
      LEFT JOIN districts d ON c.district_id = d.id
      LEFT JOIN departments dept ON c.department_id = dept.id
      LEFT JOIN users u ON c.assigned_admin_id = u.id
      ${deptFilter}
      ORDER BY c.created_at DESC
    `).all(...params);

    if (req.query.format === 'json') {
      return res.json({ data: complaints });
    }

    // Default: CSV
    if (complaints.length === 0) {
      return res.status(200).send('No data to export.');
    }

    const headers = Object.keys(complaints[0]);
    const csvRows = [
      headers.join(','),
      ...complaints.map(row =>
        headers.map(h => {
          const val = row[h] != null ? String(row[h]).replace(/"/g, '""') : '';
          return `"${val}"`;
        }).join(',')
      )
    ];

    const csvContent = csvRows.join('\n');
    const filename = `grievance_report_${new Date().toISOString().split('T')[0]}.csv`;

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csvContent);
  } catch (err) {
    console.error('Export error:', err);
    res.status(500).json({ error: 'Failed to export report.' });
  }
});

module.exports = router;
