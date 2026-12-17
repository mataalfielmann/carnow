const express = require('express');
const db = require('../database/db');

const router = express.Router();

// Middleware: User must be logged in
function requireAuth(req, res, next) {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ error: 'Please log in to continue.' });
  }
  next();
}

// Middleware: User must be Admin with verified admin email
function requireAdmin(req, res, next) {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ error: 'Please log in as an administrator.' });
  }

  const user = db.prepare('SELECT id, email, role FROM users WHERE id = ?').get(req.session.userId);
  if (!user) {
    return res.status(401).json({ error: 'User account not found.' });
  }

  const email = (user.email || '').toLowerCase().trim();
  const isAdminEmail = email === 'admin@carnow.com' || email.endsWith('@carnow.com');
  const isAdminRole = user.role === 'admin';

  if (!isAdminRole || !isAdminEmail) {
    return res.status(403).json({ error: 'Access denied. Authorized admin email required.' });
  }

  next();
}

// ─── POST /api/bookings (Create a booking for logged in user) ───────────────
router.post('/', requireAuth, (req, res) => {
  try {
    const { car_id, pickup_date, return_date, location } = req.body;

    if (!car_id || !pickup_date || !return_date) {
      return res.status(400).json({ error: 'Car ID, pickup date and return date are required.' });
    }

    const car = db.prepare('SELECT * FROM rentals WHERE id = ?').get(car_id);
    if (!car) {
      return res.status(404).json({ error: 'Car not found.' });
    }

    const start = new Date(pickup_date);
    const end = new Date(return_date);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({ error: 'Invalid date format.' });
    }

    if (end < start) {
      return res.status(400).json({ error: 'Return date cannot be earlier than pickup date.' });
    }

    // Calculate days (at least 1 day)
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const totalDays = diffDays === 0 ? 1 : diffDays;
    const totalPrice = totalDays * car.price;

    const insertStmt = db.prepare(`
      INSERT INTO bookings (user_id, car_id, pickup_date, return_date, location, total_days, total_price, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')
    `);

    const result = insertStmt.run(
      req.session.userId,
      car.id,
      pickup_date,
      return_date,
      location || 'Main Office',
      totalDays,
      totalPrice
    );

    const newBooking = db.prepare(`
      SELECT b.*, r.title as car_title, r.image as car_image, r.type as car_type, r.price as daily_price
      FROM bookings b
      JOIN rentals r ON b.car_id = r.id
      WHERE b.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json({ message: 'Booking requested successfully!', booking: newBooking });
  } catch (err) {
    console.error('Booking creation error:', err);
    res.status(500).json({ error: 'Failed to create booking.' });
  }
});

// ─── GET /api/bookings/my (Logged in user's bookings) ───────────────────────
router.get('/my', requireAuth, (req, res) => {
  try {
    const bookings = db.prepare(`
      SELECT b.*, r.title as car_title, r.image as car_image, r.type as car_type, r.transmission as car_transmission, r.price as daily_price
      FROM bookings b
      JOIN rentals r ON b.car_id = r.id
      WHERE b.user_id = ?
      ORDER BY b.id DESC
    `).all(req.session.userId);

    res.json(bookings);
  } catch (err) {
    console.error('Fetch user bookings error:', err);
    res.status(500).json({ error: 'Failed to fetch bookings.' });
  }
});

// ─── GET /api/bookings (Admin: view all bookings) ───────────────────────────
router.get('/', requireAdmin, (req, res) => {
  try {
    const bookings = db.prepare(`
      SELECT b.*, 
             u.name as user_name, u.email as user_email,
             r.title as car_title, r.image as car_image, r.type as car_type, r.transmission as car_transmission, r.price as daily_price
      FROM bookings b
      JOIN users u ON b.user_id = u.id
      JOIN rentals r ON b.car_id = r.id
      ORDER BY b.id DESC
    `).all();

    res.json(bookings);
  } catch (err) {
    console.error('Admin fetch bookings error:', err);
    res.status(500).json({ error: 'Failed to fetch all bookings.' });
  }
});

// ─── PUT /api/bookings/:id/status (Admin: confirm or cancel with reason) ────
router.put('/:id/status', requireAdmin, (req, res) => {
  try {
    const { status, admin_reason } = req.body;

    if (!['pending', 'confirmed', 'cancelled'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Must be pending, confirmed, or cancelled.' });
    }

    const updateStmt = db.prepare(`
      UPDATE bookings
      SET status = ?, admin_reason = ?
      WHERE id = ?
    `);

    const result = updateStmt.run(status, admin_reason || null, req.params.id);

  } catch (err) {
    console.error('Update booking status error:', err);
    res.status(500).json({ error: 'Failed to update booking status.' });
  }
});

// ─── DELETE /api/bookings/:id (Admin: delete booking) ──────────────────────
router.delete('/:id', requireAdmin, (req, res) => {
  try {
    const deleteStmt = db.prepare('DELETE FROM bookings WHERE id = ?');
    const result = deleteStmt.run(req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    res.json({ message: 'Booking deleted successfully.' });
  } catch (err) {
    console.error('Delete booking error:', err);
    res.status(500).json({ error: 'Failed to delete booking.' });
  }
});

module.exports = router;

