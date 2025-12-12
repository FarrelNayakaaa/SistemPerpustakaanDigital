require('dotenv').config();
const express = require('express');
const cors = require('cors');
const pool = require('./db');
const path = require('path');

const app = express();

// =========================
//         CORS FIX
// =========================
app.use(cors({
  origin: "*",   // atau ganti: ["http://127.0.0.1:5500"]
  methods: "GET,POST,PUT,DELETE,OPTIONS",
  allowedHeaders: "Content-Type, Authorization"
}));

app.use(express.json());

// =========================
//     BASIC HEALTH CHECK
// =========================
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// DB test
app.get('/db-test', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT COUNT(*) AS total_users FROM users');
    res.json({ db: 'ok', total_users: rows[0].total_users });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'DB connection failed', details: err.message });
  }
});

// =========================
//         ROUTES
// =========================

// AUTH
app.use('/auth', require('./routes/auth'));

// BOOKS
app.use('/books', require('./routes/book'));

// BORROW
app.use('/borrow', require('./routes/borrow'));

// RETURN
app.use('/return', require('./routes/return'));

// RENEW
app.use('/renew', require('./routes/renew'));

// RESERVATION
app.use('/reserve', require('./routes/reservations'));

// FINES / DENDA
app.use('/fines', require('./routes/fines'));

// REPORTS
app.use('/reports', require('./routes/reports'));

// CATEGORIES
app.use('/categories', require('./routes/categories'));

// PUBLISHERS
app.use('/publishers', require('./routes/publishers'));

// COPIES
app.use('/copies', require('./routes/copies'));

// MEMBERS / ANGGOTA
app.use('/members', require('./routes/members'));

// REWARDS & POINTS
app.use('/rewards', require('./routes/rewards'));

// EBOOK
app.use('/ebooks', require('./routes/ebook'));

//notif
app.use('/notifications', require('./routes/notifications'));

app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// =========================
//      START SERVER
// =========================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
