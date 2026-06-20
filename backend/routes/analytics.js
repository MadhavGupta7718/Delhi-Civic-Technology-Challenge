const express = require('express');
const db = require('../config/db');
const { authenticateToken } = require('../middleware/auth');
const { requireAdminOrCMO } = require('../middleware/rbac');

const router = express.Router();

router.use(authenticateToken, requireAdminOrCMO);

// ─── OVERVIEW STATS ──────────────────────────────────────
router.get('/overview', (req, res) => {
  try {
    let deptFilter = '';
    const params = [];
    if (req.user.role === 'admin' && req.user.department_id) {
      deptFilter = ' WHERE department_id = ?';
      params.push(req.user.department_id);
    }

    const total = db.prepare(`SELECT COUNT(*) as count FROM complaints${deptFilter}`).get(...params).count;
    const pending = db.prepare(`SELECT COUNT(*) as count FROM complaints${deptFilter ? deptFilter + ' AND' : ' WHERE'} status = 'pending'`).get(...params).count;
    const assigned = db.prepare(`SELECT COUNT(*) as count FROM complaints${deptFilter ? deptFilter + ' AND' : ' WHERE'} status = 'assigned'`).get(...params).count;
    const inProgress = db.prepare(`SELECT COUNT(*) as count FROM complaints${deptFilter ? deptFilter + ' AND' : ' WHERE'} status = 'in_progress'`).get(...params).count;
    const resolved = db.prepare(`SELECT COUNT(*) as count FROM complaints${deptFilter ? deptFilter + ' AND' : ' WHERE'} status = 'resolved'`).get(...params).count;
    const closed = db.prepare(`SELECT COUNT(*) as count FROM complaints${deptFilter ? deptFilter + ' AND' : ' WHERE'} status = 'closed'`).get(...params).count;
    const rejected = db.prepare(`SELECT COUNT(*) as count FROM complaints${deptFilter ? deptFilter + ' AND' : ' WHERE'} status = 'rejected'`).get(...params).count;

    // SLA breached
    const overdue = db.prepare(`
      SELECT COUNT(*) as count FROM complaints 
      ${deptFilter ? deptFilter + ' AND' : ' WHERE'} 
      sla_deadline < datetime('now') AND status NOT IN ('resolved', 'closed', 'rejected')
    `).get(...params).count;

    // Critical complaints
    const critical = db.prepare(`
      SELECT COUNT(*) as count FROM complaints 
      ${deptFilter ? deptFilter + ' AND' : ' WHERE'} 
      priority = 'critical' AND status NOT IN ('resolved', 'closed', 'rejected')
    `).get(...params).count;

    // Average resolution time (hours) for resolved complaints
    const avgResolution = db.prepare(`
      SELECT AVG(
        (julianday(resolved_at) - julianday(created_at)) * 24
      ) as avg_hours
      FROM complaints 
      ${deptFilter ? deptFilter + ' AND' : ' WHERE'} 
      status = 'resolved' AND resolved_at IS NOT NULL
    `).get(...params);

    res.json({
      total,
      by_status: { pending, assigned, in_progress: inProgress, resolved, closed, rejected },
      overdue,
      critical,
      avg_resolution_hours: avgResolution.avg_hours ? Math.round(avgResolution.avg_hours) : null,
      resolution_rate: total > 0 ? Math.round(((resolved + closed) / total) * 100) : 0,
    });
  } catch (err) {
    console.error('Analytics overview error:', err);
    res.status(500).json({ error: 'Failed to fetch analytics.' });
  }
});

// ─── DISTRICT-WISE BREAKDOWN ─────────────────────────────
router.get('/districts', (req, res) => {
  try {
    let deptFilter = '';
    const params = [];
    if (req.user.role === 'admin' && req.user.department_id) {
      deptFilter = ' AND c.department_id = ?';
      params.push(req.user.department_id);
    }

    const data = db.prepare(`
      SELECT d.name as district, d.code,
        COUNT(*) as total,
        SUM(CASE WHEN c.status = 'pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN c.status = 'resolved' THEN 1 ELSE 0 END) as resolved,
        SUM(CASE WHEN c.priority = 'critical' THEN 1 ELSE 0 END) as critical,
        SUM(CASE WHEN c.sla_deadline < datetime('now') AND c.status NOT IN ('resolved','closed','rejected') THEN 1 ELSE 0 END) as overdue
      FROM complaints c
      JOIN districts d ON c.district_id = d.id
      WHERE 1=1 ${deptFilter}
      GROUP BY d.name, d.code
      ORDER BY total DESC
    `).all(...params);

    res.json({ data });
  } catch (err) {
    console.error('District analytics error:', err);
    res.status(500).json({ error: 'Failed to fetch district analytics.' });
  }
});

// ─── DEPARTMENT EFFICIENCY ───────────────────────────────
router.get('/departments', (req, res) => {
  try {
    const data = db.prepare(`
      SELECT dept.name as department, dept.code,
        COUNT(*) as total,
        SUM(CASE WHEN c.status = 'resolved' THEN 1 ELSE 0 END) as resolved,
        SUM(CASE WHEN c.status = 'pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN c.sla_deadline < datetime('now') AND c.status NOT IN ('resolved','closed','rejected') THEN 1 ELSE 0 END) as overdue,
        ROUND(AVG(CASE WHEN c.resolved_at IS NOT NULL THEN (julianday(c.resolved_at) - julianday(c.created_at)) * 24 END), 1) as avg_resolution_hours
      FROM complaints c
      JOIN departments dept ON c.department_id = dept.id
      GROUP BY dept.name, dept.code
      ORDER BY total DESC
    `).all();

    res.json({ data });
  } catch (err) {
    console.error('Department analytics error:', err);
    res.status(500).json({ error: 'Failed to fetch department analytics.' });
  }
});

// ─── CATEGORY-WISE BREAKDOWN ─────────────────────────────
router.get('/categories', (req, res) => {
  try {
    let deptFilter = '';
    const params = [];
    if (req.user.role === 'admin' && req.user.department_id) {
      deptFilter = ' WHERE department_id = ?';
      params.push(req.user.department_id);
    }

    const data = db.prepare(`
      SELECT category, 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) as resolved,
        SUM(CASE WHEN priority = 'critical' THEN 1 ELSE 0 END) as critical
      FROM complaints
      ${deptFilter}
      GROUP BY category
      ORDER BY total DESC
    `).all(...params);

    res.json({ data });
  } catch (err) {
    console.error('Category analytics error:', err);
    res.status(500).json({ error: 'Failed to fetch category analytics.' });
  }
});

// ─── SLA COMPLIANCE ──────────────────────────────────────
router.get('/sla', (req, res) => {
  try {
    let deptFilter = '';
    const params = [];
    if (req.user.role === 'admin' && req.user.department_id) {
      deptFilter = ' WHERE department_id = ?';
      params.push(req.user.department_id);
    }

    const total = db.prepare(`SELECT COUNT(*) as count FROM complaints${deptFilter}`).get(...params).count;
    const withinSLA = db.prepare(`
      SELECT COUNT(*) as count FROM complaints 
      ${deptFilter ? deptFilter + ' AND' : ' WHERE'} 
      (sla_deadline >= datetime('now') OR status IN ('resolved', 'closed', 'rejected'))
    `).get(...params).count;
    const breached = total - withinSLA;

    // Overdue by priority
    const overdueByPriority = db.prepare(`
      SELECT priority, COUNT(*) as count 
      FROM complaints 
      ${deptFilter ? deptFilter + ' AND' : ' WHERE'} 
      sla_deadline < datetime('now') AND status NOT IN ('resolved', 'closed', 'rejected')
      GROUP BY priority
    `).all(...params);

    res.json({
      total,
      within_sla: withinSLA,
      breached,
      compliance_rate: total > 0 ? Math.round((withinSLA / total) * 100) : 100,
      overdue_by_priority: overdueByPriority,
    });
  } catch (err) {
    console.error('SLA analytics error:', err);
    res.status(500).json({ error: 'Failed to fetch SLA analytics.' });
  }
});

module.exports = router;
