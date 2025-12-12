require('dotenv').config();
const pool = require('../db'); 
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// ===============================
// REGISTER
// ===============================
exports.register = async (req, res) => {
  // [BARU] Menerima national_id (NIK) dari body request
  const { name, email, password, phone, address, national_id } = req.body;

  try {
    // Validasi Input Dasar
    if (!name || !email || !password || !national_id) {
        return res.status(400).json({ error: "Nama, Email, Password, dan NIK (KTP) wajib diisi." });
    }

    const conn = await pool.getConnection();
    await conn.beginTransaction();

    try {
        // 1. Cek email sudah dipakai?
        const [exists] = await conn.query(
          "SELECT user_id FROM users WHERE email = ?",
          [email]
        );

        if (exists.length > 0) {
          throw new Error("Email sudah terdaftar.");
        }

        // 2. Hash password
        const hash = await bcrypt.hash(password, 10);

        // 3. Insert ke tabel USERS
        const [userResult] = await conn.query(
          `INSERT INTO users (name, email, password, role, status)
           VALUES (?, ?, ?, 'member', 'active')`,
          [name, email, hash]
        );

        const user_id = userResult.insertId;

        // Generate member_code: M + Timestamp (agar unik)
        const member_code = "M" + Date.now().toString().slice(-8);

        // 4. Insert ke MEMBER_PROFILES (Termasuk national_id)
        await conn.query(
          `INSERT INTO member_profiles (user_id, member_code, national_id, phone, address, join_date, max_borrow, points)
           VALUES (?, ?, ?, ?, ?, CURDATE(), 3, 0)`,
          [user_id, member_code, national_id, phone || null, address || null]
        );

        await conn.commit();
        res.json({ message: "Registrasi berhasil", user_id, member_code });

    } catch (err) {
        await conn.rollback();
        // Lempar error ke blok catch luar agar response dikirim
        throw err;
    } finally {
        conn.release();
    }

  } catch (err) {
    console.error(err);
    // Cek pesan error untuk memberikan status code yg sesuai
    const status = err.message === "Email sudah terdaftar." ? 400 : 500;
    res.status(status).json({ error: err.message || "Gagal registrasi" });
  }
};

// ===============================
// LOGIN
// ===============================
exports.login = async (req, res) => {
  const { email, password } = req.body;

  try {
    // Ambil user
    const [rows] = await pool.query(
      "SELECT user_id, name, email, password, role, status FROM users WHERE email = ?",
      [email]
    );

    if (rows.length === 0) {
      return res.status(400).json({ error: "Email tidak ditemukan" });
    }

    const user = rows[0];

    if (user.status !== "active") {
      return res.status(403).json({ error: "Akun tidak aktif atau disuspend" });
    }

    // Cek password
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(400).json({ error: "Password salah" });
    }

    // Buat JWT
    const token = jwt.sign(
      {
        user_id: user.user_id, // Payload token
        id: user.user_id,      // Tambahan redundansi biar aman (req.user.id / req.user.user_id)
        role: user.role,
        name: user.name
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      message: "Login berhasil",
      token,
      user: {
        user_id: user.user_id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Gagal login", details: err.message });
  }
};