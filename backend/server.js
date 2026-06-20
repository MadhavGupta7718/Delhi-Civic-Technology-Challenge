const express = require('express');
const cors = require('cors');
const path = require('path');
const seed = require('./seed/seed');

// Initialize database and seed
seed();

const authRoutes = require('./routes/auth');
const complaintsRoutes = require('./routes/complaints');
const adminsRoutes = require('./routes/admins');
const analyticsRoutes = require('./routes/analytics');
const reportsRoutes = require('./routes/reports');
const db = require('./config/db');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ─── ROUTES ──────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/complaints', complaintsRoutes);
app.use('/api/admins', adminsRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/reports', reportsRoutes);

// ─── REFERENCE DATA ROUTES ──────────────────────────────
app.get('/api/districts', (req, res) => {
  try {
    const districts = db.prepare('SELECT * FROM districts ORDER BY name').all();
    res.json({ data: districts });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch districts.' });
  }
});

app.get('/api/departments', (req, res) => {
  try {
    const departments = db.prepare('SELECT * FROM departments ORDER BY name').all();
    res.json({ data: departments });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch departments.' });
  }
});

// ─── HEALTH CHECK ────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── ERROR HANDLER ───────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error.' });
});

app.listen(PORT, () => {
  console.log(`\n🚀 Server running on http://localhost:${PORT}`);
  console.log(`📋 API Health: http://localhost:${PORT}/api/health\n`);
});
