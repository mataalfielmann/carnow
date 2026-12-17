const express = require('express');
const path = require('path');
const multer = require('multer');
const db = require('../database/db');

const router = express.Router();

// Multer storage configuration: uploads to public/uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '../public/uploads'));
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'car-' + uniqueSuffix + ext);
  }
});

// File filter: images only
const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed!'), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// Middleware to protect modifications for Admins only (verified role & admin email)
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

// GET all rentals (public for website and admin)
router.get('/', (req, res) => {
  try {
    const rentals = db.prepare('SELECT * FROM rentals ORDER BY id ASC').all();
    res.json(rentals);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch rentals' });
  }
});

// GET single rental by ID
router.get('/:id', (req, res) => {
  try {
    const rental = db.prepare('SELECT * FROM rentals WHERE id = ?').get(req.params.id);
    if (!rental) {
      return res.status(404).json({ error: 'Rental not found' });
    }
    res.json(rental);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch rental' });
  }
});

// POST create rental (Admin only, supports image upload)
router.post('/', requireAdmin, upload.single('imageFile'), (req, res) => {
  try {
    const { title, type, transmission, price } = req.body;
    let image = req.body.image;

    // If an image file was uploaded, use the relative path to uploads/
    if (req.file) {
      image = 'uploads/' + req.file.filename;
    }

    if (!title || !type || !transmission || price === undefined || !image) {
      return res.status(400).json({ error: 'All fields including an image are required' });
    }

    const insertStmt = db.prepare(`
      INSERT INTO rentals (title, type, transmission, price, image)
      VALUES (?, ?, ?, ?, ?)
    `);
    const result = insertStmt.run(title, type, transmission, Number(price), image);

    const newRental = db.prepare('SELECT * FROM rentals WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(newRental);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to create rental' });
  }
});

// PUT update rental (Admin only, supports image upload or keeping existing image)
router.put('/:id', requireAdmin, upload.single('imageFile'), (req, res) => {
  try {
    const { title, type, transmission, price } = req.body;
    let image = req.body.image;

    // If a new image was uploaded, overwrite with new path
    if (req.file) {
      image = 'uploads/' + req.file.filename;
    }

    // If no new image and no existing image path passed, keep current database image
    if (!image) {
      const current = db.prepare('SELECT image FROM rentals WHERE id = ?').get(req.params.id);
      if (current) image = current.image;
    }

    if (!title || !type || !transmission || price === undefined || !image) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const updateStmt = db.prepare(`
      UPDATE rentals
      SET title = ?, type = ?, transmission = ?, price = ?, image = ?
      WHERE id = ?
    `);
    const result = updateStmt.run(title, type, transmission, Number(price), image, req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Rental not found' });
    }

    const updatedRental = db.prepare('SELECT * FROM rentals WHERE id = ?').get(req.params.id);
    res.json(updatedRental);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to update rental' });
  }
});

// DELETE rental (Admin only)
router.delete('/:id', requireAdmin, (req, res) => {
  try {
    const deleteStmt = db.prepare('DELETE FROM rentals WHERE id = ?');
    const result = deleteStmt.run(req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Rental not found' });
    }

    res.json({ message: 'Rental deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete rental' });
  }
});

module.exports = router;
