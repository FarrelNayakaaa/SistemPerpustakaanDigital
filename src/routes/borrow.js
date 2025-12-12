const express = require("express");
const router = express.Router();
const pool = require("../db");
const auth = require("../middleware/auth");
const LOAN_DURATION_DAYS = 7;

// =========================================
// 1. ENDPOINT: RIWAYAT (Updated for Hybrid)
// =========================================
router.get("/history", auth, async (req, res) => {
    try {
        // Menggunakan LEFT JOIN agar bisa menampilkan history Buku Fisik & Ebook
        const [rows] = await pool.query(`
            SELECT 
                l.loan_date, 
                l.return_date, 
                l.fine_amount, 
                l.return_condition, 
                b.title
            FROM loans l 
            LEFT JOIN copies c ON l.copy_id = c.copy_id
            LEFT JOIN ebooks e ON l.ebook_id = e.ebook_id
            JOIN books b ON (c.book_id = b.book_id OR e.book_id = b.book_id)
            WHERE l.user_id = ? AND l.status IN ('returned', 'lost')
            ORDER BY l.return_date DESC
        `, [req.user.id]);
        
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: err.message });
    }
});

// =========================================
// 2. ENDPOINT: PINJAMAN AKTIF (Updated for Hybrid)
// =========================================
router.get("/my", auth, async (req, res) => {
    try {
        // LEFT JOIN penting agar ebook (yang copy_id nya NULL) tetap muncul
        const [rows] = await pool.query(`
            SELECT 
                l.loan_id, 
                l.loan_date, 
                l.due_date, 
                l.status, 
                l.fine_amount, 
                l.copy_id, 
                l.ebook_id,
                b.title, 
                b.isbn
            FROM loans l 
            LEFT JOIN copies c ON l.copy_id = c.copy_id
            LEFT JOIN ebooks e ON l.ebook_id = e.ebook_id
            JOIN books b ON (c.book_id = b.book_id OR e.book_id = b.book_id)
            WHERE l.user_id = ? AND l.status = 'borrowed'
            ORDER BY l.due_date ASC
        `, [req.user.id]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// =========================================
// 3. ENDPOINT: PROSES PINJAM (Fisik)
// =========================================
// (Kode lama Anda tetap aman)
router.post("/", auth, async (req, res) => {
    const { book_id } = req.body;
    const user_id = req.user.id;

    if (!book_id) return res.status(400).json({ message: "book_id required" });

    try {
        const conn = await pool.getConnection();
        await conn.beginTransaction();
        try {
            const [profile] = await conn.query("SELECT max_borrow FROM member_profiles WHERE user_id = ?", [user_id]);
            const maxLimit = profile.length ? profile[0].max_borrow : 3;
            const [active] = await conn.query("SELECT COUNT(*) as total FROM loans WHERE user_id = ? AND status='borrowed'", [user_id]);
            if (active[0].total >= maxLimit) throw new Error("Batas peminjaman tercapai.");

            const [copy] = await conn.query("SELECT copy_id FROM copies WHERE book_id = ? AND status='available' LIMIT 1 FOR UPDATE", [book_id]);
            if (copy.length === 0) throw new Error("Stok buku fisik habis.");
            
            const dueDate = new Date();
            dueDate.setDate(dueDate.getDate() + LOAN_DURATION_DAYS);
            
            await conn.query("UPDATE copies SET status='loaned' WHERE copy_id=?", [copy[0].copy_id]);
            await conn.query("INSERT INTO loans (user_id, copy_id, loan_date, due_date, status) VALUES (?, ?, NOW(), ?, 'borrowed')", 
                [user_id, copy[0].copy_id, dueDate]);
            await conn.query("UPDATE reservations SET status='cancelled' WHERE user_id=? AND book_id=? AND status='waiting'", [user_id, book_id]);

            await conn.commit();
            res.json({ message: "Peminjaman berhasil!", due_date: dueDate });
        } catch (error) {
            await conn.rollback();
            throw error;
        } finally { conn.release(); }
    } catch (err) {
        const status = err.message.includes("Batas") || err.message.includes("Stok") ? 400 : 500;
        res.status(status).json({ message: err.message });
    }
});

module.exports = router;