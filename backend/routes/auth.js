const express = require('express');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');
const { generateToken, authenticateToken } = require('../middleware/auth');

const router = express.Router();

// ─── ADMIN / CMO LOGIN ───────────────────────────────────
router.post('/admin/login', (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = db.prepare(`
      SELECT u.*, d.name as department_name, d.code as department_code 
      FROM users u 
      LEFT JOIN departments d ON u.department_id = d.id 
      WHERE u.email = ? AND u.is_active = 1
    `).get(email.toLowerCase().trim());

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isValidPassword = bcrypt.compareSync(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = generateToken({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      department_id: user.department_id,
      department_name: user.department_name,
      department_code: user.department_code,
    });

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        department_id: user.department_id,
        department_name: user.department_name,
        department_code: user.department_code,
        phone: user.phone,
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// ─── CITIZEN: REQUEST OTP ─────────────────────────────────
router.post('/citizen/request-otp', (req, res) => {
  try {
    const { name, mobile } = req.body;

    if (!name || !mobile) {
      return res.status(400).json({ error: 'Name and mobile number are required.' });
    }

    // Validate mobile number (10 digits)
    if (!/^\d{10}$/.test(mobile)) {
      return res.status(400).json({ error: 'Invalid mobile number. Must be 10 digits.' });
    }

    // Invalidate any existing OTPs for this mobile
    db.prepare('UPDATE otp_tokens SET is_used = 1 WHERE mobile = ? AND is_used = 0').run(mobile);

    // Generate mock OTP (always 123456 for MVP)
    const otpCode = '123456';
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // 10 minutes

    db.prepare('INSERT INTO otp_tokens (id, mobile, otp_code, expires_at) VALUES (?, ?, ?, ?)')
      .run(uuidv4(), mobile, otpCode, expiresAt);

    // Create or update citizen record
    const existingCitizen = db.prepare('SELECT * FROM citizens WHERE mobile = ?').get(mobile);
    if (!existingCitizen) {
      db.prepare('INSERT INTO citizens (id, name, mobile) VALUES (?, ?, ?)')
        .run(uuidv4(), name, mobile);
    }

    console.log(`📱 OTP for ${mobile}: ${otpCode}`);

    res.json({
      success: true,
      message: 'OTP sent to your mobile number.',
      // In production, never send OTP in response. This is for MVP demo only.
      debug_otp: process.env.NODE_ENV !== 'production' ? otpCode : undefined,
    });
  } catch (err) {
    console.error('OTP request error:', err);
    res.status(500).json({ error: 'Failed to send OTP. Please try again.' });
  }
});

// ─── CITIZEN: VERIFY OTP ─────────────────────────────────
router.post('/citizen/verify-otp', (req, res) => {
  try {
    const { mobile, otp } = req.body;

    if (!mobile || !otp) {
      return res.status(400).json({ error: 'Mobile number and OTP are required.' });
    }

    const otpRecord = db.prepare(`
      SELECT * FROM otp_tokens 
      WHERE mobile = ? AND otp_code = ? AND is_used = 0 AND expires_at > datetime('now')
      ORDER BY created_at DESC LIMIT 1
    `).get(mobile, otp);

    if (!otpRecord) {
      return res.status(401).json({ error: 'Invalid or expired OTP.' });
    }

    // Mark OTP as used
    db.prepare('UPDATE otp_tokens SET is_used = 1 WHERE id = ?').run(otpRecord.id);

    // Mark citizen as verified
    db.prepare('UPDATE citizens SET is_verified = 1 WHERE mobile = ?').run(mobile);

    // Get citizen
    const citizen = db.prepare('SELECT * FROM citizens WHERE mobile = ?').get(mobile);

    const token = generateToken({
      id: citizen.id,
      name: citizen.name,
      mobile: citizen.mobile,
      role: 'citizen',
    });

    res.json({
      token,
      user: {
        id: citizen.id,
        name: citizen.name,
        mobile: citizen.mobile,
        role: 'citizen',
      }
    });
  } catch (err) {
    console.error('OTP verify error:', err);
    res.status(500).json({ error: 'Verification failed. Please try again.' });
  }
});

// ─── GET CURRENT USER ─────────────────────────────────────
router.get('/me', authenticateToken, (req, res) => {
  try {
    if (req.user.role === 'citizen') {
      const citizen = db.prepare('SELECT * FROM citizens WHERE id = ?').get(req.user.id);
      if (!citizen) return res.status(404).json({ error: 'User not found.' });
      return res.json({ user: { ...citizen, role: 'citizen' } });
    }

    const user = db.prepare(`
      SELECT u.id, u.name, u.email, u.role, u.phone, u.department_id, 
             d.name as department_name, d.code as department_code
      FROM users u 
      LEFT JOIN departments d ON u.department_id = d.id 
      WHERE u.id = ?
    `).get(req.user.id);

    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json({ user });
  } catch (err) {
    console.error('Get user error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

module.exports = router;
