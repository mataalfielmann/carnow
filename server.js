const express = require('express');
const path    = require('path');
const session = require('express-session');

const authRoutes = require('./routes/auth');
const rentalRoutes = require('./routes/rentals');
const bookingRoutes = require('./routes/bookings');
const db = require('./database/db');

const app  = express();
const PORT = process.env.PORT || 3005;

// ─── Middleware ────────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: process.env.SESSION_SECRET || 'carnow-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, maxAge: 1000 * 60 * 60 * 24 }
}));

// ─── Admin Verification Helper ─────────────────────────────────────────────
const ADMIN_EMAILS = ['admin@carnow.com'];

function isAuthorizedAdmin(req) {
  if (!req.session || !req.session.userId) return false;

  try {
    const user = db.prepare('SELECT id, email, role FROM users WHERE id = ?').get(req.session.userId);
    if (!user) return false;

    const email = (user.email || '').toLowerCase().trim();
    const isAdminEmail = ADMIN_EMAILS.includes(email) || email.endsWith('@carnow.com');
    const isAdminRole  = user.role === 'admin';

    return isAdminRole && isAdminEmail;
  } catch (err) {
    console.error('Admin authorization check error:', err);
    return false;
  }
}

// ─── API Routes ────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/rentals', rentalRoutes);
app.use('/api/bookings', bookingRoutes);

// ─── Admin Page Protection ─────────────────────────────────────────────────
// Only authenticated users with admin role and verified admin email can access admin
app.get('/admin', (req, res) => {
  if (isAuthorizedAdmin(req)) {
    return res.sendFile(path.join(__dirname, 'public', 'admin.html'));
  }
  // Redirect non-admins or guests back to home page
  res.redirect('/?error=unauthorized');
});

// Protect direct request to /admin.html as well
app.get('/admin.html', (req, res) => {
  res.redirect('/admin');
});

// ─── User Profile Page Protection ──────────────────────────────────────────
app.get('/profile', (req, res) => {
  if (req.session && req.session.userId) {
    return res.sendFile(path.join(__dirname, 'public', 'profile.html'));
  }
  res.redirect('/?login=required');
});

app.get('/profile.html', (req, res) => {
  res.redirect('/profile');
});

// ─── Booking Page ──────────────────────────────────────────────────────────
app.get('/book', (req, res) => {
  if (req.session && req.session.userId) {
    return res.sendFile(path.join(__dirname, 'public', 'book.html'));
  }
  const carParam = req.query.carId ? `&carId=${req.query.carId}` : '';
  res.redirect(`/?login=required${carParam}`);
});

app.get('/book.html', (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(`/book${query}`);
});

// ─── Static Files ──────────────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, 'public')));

// ─── Fallback ──────────────────────────────────────────────────────────────
app.get('/{*splat}', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
