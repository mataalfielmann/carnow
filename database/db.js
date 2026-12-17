const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');

const db = new Database(path.join(__dirname, 'carnow.db'));

// Create users table with role column
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT    NOT NULL,
    email      TEXT    NOT NULL UNIQUE,
    password   TEXT    NOT NULL,
    role       TEXT    DEFAULT 'user',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Add role column if users table was created previously without it
try {
  db.exec(`ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'user'`);
} catch (e) {
  // column already exists
}

// Ensure default Admin user exists: admin@carnow.com / admin123
const existingAdmin = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@carnow.com');
if (!existingAdmin) {
  const adminHashed = bcrypt.hashSync('admin123', 10);
  db.prepare(`
    INSERT INTO users (name, email, password, role)
    VALUES (?, ?, ?, ?)
  `).run('Admin', 'admin@carnow.com', adminHashed, 'admin');
}

// Create rentals table
db.exec(`
  CREATE TABLE IF NOT EXISTS rentals (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    title        TEXT    NOT NULL,
    type         TEXT    NOT NULL,
    transmission TEXT    NOT NULL,
    price        REAL    NOT NULL,
    image        TEXT    NOT NULL,
    created_at   DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Create bookings table
db.exec(`
  CREATE TABLE IF NOT EXISTS bookings (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id      INTEGER NOT NULL,
    car_id       INTEGER NOT NULL,
    pickup_date  TEXT    NOT NULL,
    return_date  TEXT    NOT NULL,
    location     TEXT,
    total_days   INTEGER NOT NULL,
    total_price  REAL    NOT NULL,
    status       TEXT    DEFAULT 'pending',
    admin_reason TEXT,
    created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(car_id) REFERENCES rentals(id)
  )
`);

// Seed default rental cars if empty
const countRow = db.prepare('SELECT COUNT(*) as count FROM rentals').get();
if (countRow.count === 0) {
  const insertStmt = db.prepare(`
    INSERT INTO rentals (title, type, transmission, price, image)
    VALUES (?, ?, ?, ?, ?)
  `);

  const initialCars = [
    ['Rolls-Royce', 'Sedan', 'Automatic', 299, 'images/rental-1.png'],
    ['Macan 4', 'Sedan', 'Automatic', 299, 'images/rental-2.png'],
    ['Cayenne S E-Hybrid', 'Sedan', 'Automatic/Manual', 299, 'images/rental-3.png'],
    ['Nissan GT-R', 'Sedan', 'Automatic', 299, 'images/rental-4.png'],
    ['Panamera Turbo', 'Sedan', 'Automatic', 299, 'images/rental-5.png'],
    ['Nissan Ariya', 'Sedan', 'Automatic', 299, 'images/rental-6.png'],
    
  ];

  for (const car of initialCars) {
    insertStmt.run(...car);
  }
}

module.exports = db;
