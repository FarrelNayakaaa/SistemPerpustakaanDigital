const express = require("express");
const router = express.Router();
const pool = require("../db");
const auth = require("../middleware/auth");

// =========================================
// BUAT RESERVASI
// =========================================
router.post("/", auth, async (req, res) => {
    // 1. Perbaikan User ID: Sesuaikan dengan auth.js (req.user.id)
    const user_id = req.user.id; 
    const { book_id } = req.body;

    if (!book_id) {
        return res.status(400).json({ message: "book_id is required" });
    }

    try {
        // Gunakan pool query langsung agar lebih aman (auto release)
        
        // -----------------------------------------------------
        // LANGKAH 1: Cek apakah user sedang meminjam buku ini?
        // PERBAIKAN SQL: Tabel loans tidak punya book_id, harus JOIN ke copies
        // -----------------------------------------------------
        const [loanCheck] = await pool.query(
            `SELECT l.* FROM loans l
             JOIN copies c ON l.copy_id = c.copy_id
             WHERE l.user_id = ? 
             AND c.book_id = ? 
             AND l.status = 'borrowed'`,
            [user_id, book_id]
        );

        if (loanCheck.length > 0) {
            return res.status(400).json({
                message: "Anda sedang meminjam buku ini. Tidak bisa reservasi."
            });
        }

        // -----------------------------------------------------
        // LANGKAH 2: Cek apakah user sudah antre (waiting)?
        // (Tabel reservations punya book_id, jadi ini aman)
        // -----------------------------------------------------
        const [reserveCheck] = await pool.query(
            `SELECT * FROM reservations 
             WHERE user_id = ? AND book_id = ? AND status = 'waiting'`,
            [user_id, book_id]
        );

        if (reserveCheck.length > 0) {
            return res.status(400).json({
                message: "Anda sudah berada dalam antrean reservasi untuk buku ini."
            });
        }

        // -----------------------------------------------------
        // LANGKAH 3: Cek ketersediaan copy fisik
        // Jika ada yg available, tolak reservasi (suruh pinjam langsung)
        // -----------------------------------------------------
        const [copies] = await pool.query(
            `SELECT * FROM copies 
             WHERE book_id = ? AND status = 'available'`,
            [book_id]
        );

        if (copies.length > 0) {
            return res.status(400).json({
                message: "Stok buku tersedia! Silakan langsung pinjam, tidak perlu reservasi."
            });
        }

        // -----------------------------------------------------
        // LANGKAH 4: Buat reservasi baru
        // -----------------------------------------------------
        const [result] = await pool.query(
            `INSERT INTO reservations (user_id, book_id, status, reserved_at)
             VALUES (?, ?, 'waiting', NOW())`,
            [user_id, book_id]
        );

        res.status(201).json({
            message: "Berhasil! Anda masuk antrean reservasi.",
            reservation_id: result.insertId
        });

    } catch (err) {
        console.error("Reservation Error:", err);
        res.status(500).json({
            error: "Gagal memproses reservasi",
            details: err.message
        });
    }
});

// =========================================
// LIHAT DAFTAR RESERVASI SAYA
// =========================================
router.get("/my", auth, async (req, res) => {
    try {
        // Perbaikan: Gunakan req.user.id
        const user_id = req.user.id;

        const [rows] = await pool.query(
            `SELECT r.*, b.title, b.isbn
             FROM reservations r
             JOIN books b ON r.book_id = b.book_id
             WHERE r.user_id = ?
             ORDER BY r.reserved_at DESC`,
            [user_id]
        );

        res.json({ reservations: rows });

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// =========================================
// BATALKAN RESERVASI
// =========================================
router.put("/cancel/:id", auth, async (req, res) => {
    const reservation_id = req.params.id;
    // Perbaikan: Gunakan req.user.id
    const user_id = req.user.id;

    try {
        const [result] = await pool.query(
            `UPDATE reservations 
             SET status = 'cancelled' 
             WHERE reservation_id = ? AND user_id = ?`,
            [reservation_id, user_id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Reservasi tidak ditemukan atau bukan milik Anda" });
        }

        res.json({ message: "Reservasi berhasil dibatalkan" });

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;