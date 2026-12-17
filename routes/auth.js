const express = require('express');
const bcrypt  = require('bcryptjs');
const db      = require('../database/db');

const router = express.Router();

// ─── POST /api/auth/register ───────────────────────────────────────────────
router.post('/register', async (req, res) => {
  const { name, email, password, confirmPassword } = req.body;

  if (!name || !email || !password || !confirmPassword)
    return res.status(400).json({ error: 'All fields are required.' });

  if (password !== confirmPassword)
    return res.status(400).json({ error: 'Passwords do not match.' });

  if (password.length < 6)
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing)
    return res.status(409).json({ error: 'Email is already registered.' });

  const hashed = await bcrypt.hash(password, 10);
  const result = db
    .prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)')
    .run(name, email, hashed, 'user');

  req.session.userId   = result.lastInsertRowid;
  req.session.userName = name;
  req.session.userRole = 'user';

  res.status(201).json({ 
    message: 'Account created!', 
    user: { id: result.lastInsertRowid, name, email, role: 'user' } 
  });
});

// ─── POST /api/auth/login ──────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password)
    return res.status(400).json({ error: 'Email and password are required.' });

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !user.password)
    return res.status(401).json({ error: 'Invalid email or password.' });

  const match = await bcrypt.compare(password, user.password);
  if (!match)
    return res.status(401).json({ error: 'Invalid email or password.' });

  req.session.userId   = user.id;
  req.session.userName = user.name;
  req.session.userEmail = user.email;
  req.session.userRole = user.role || 'user';

  res.json({ 
    message: 'Logged in!', 
    user: { id: user.id, name: user.name, email: user.email, role: user.role || 'user' } 
  });
});

// ─── POST /api/auth/logout ─────────────────────────────────────────────────
router.post('/logout', (req, res) => {
  req.session.destroy();
  res.json({ message: 'Logged out.' });
});

// ─── GET /api/auth/me ──────────────────────────────────────────────────────
router.get('/me', (req, res) => {
  if (!req.session.userId)
    return res.status(401).json({ error: 'Not logged in.' });

  const user = db
    .prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?')
    .get(req.session.userId);

  if (!user) {
    req.session.destroy();
    return res.status(401).json({ error: 'User not found.' });
  }

  res.json({ user });
});

module.exports = router;
