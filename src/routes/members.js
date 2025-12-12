const express = require("express");
const router = express.Router();
const pool = require("../db");
const auth = require("../middleware/auth");
const admin = require("../middleware/admin");
const bcrypt = require("bcryptjs");

// ==================================================================
// 1. MEMBER SELF-SERVICE (Profil Saya)
// ==================================================================

// GET: Ambil Detail Profil Sendiri
router.get('/me', auth, async (req, res) => {
    try {
        const userId = req.user.id;
        
        const [rows] = await pool.query(`
            SELECT u.name, u.email, u.created_at, 
                   mp.member_code, mp.phone, mp.address, mp.national_id, mp.points, mp.join_date
            FROM users u
            LEFT JOIN member_profiles mp ON u.user_id = mp.user_id
            WHERE u.user_id = ?
        `, [userId]);

        if (rows.length === 0) return res.status(404).json({ message: "Profil tidak ditemukan" });

        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT: Update Profil Sendiri (Nama, HP, Alamat)
router.put('/me', auth, async (req, res) => {
    const userId = req.user.id;
    const { name, phone, address } = req.body;

    try {
        const conn = await pool.getConnection();
        await conn.beginTransaction();

        try {
            // Update tabel Users
            await conn.query("UPDATE users SET name = ? WHERE user_id = ?", [name, userId]);
            
            // Update tabel Profiles
            await conn.query("UPDATE member_profiles SET phone = ?, address = ? WHERE user_id = ?", [phone, address, userId]);

            await conn.commit();
            res.json({ message: "Profil berhasil diperbarui!" });
        } catch (error) {
            await conn.rollback();
            throw error;
        } finally {
            conn.release();
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT: Ganti Password
router.put('/me/password', auth, async (req, res) => {
    const userId = req.user.id;
    const { current_password, new_password } = req.body;

    try {
        // Ambil password lama
        const [[user]] = await pool.query("SELECT password FROM users WHERE user_id = ?", [userId]);
        
        // Cek password lama
        const valid = await bcrypt.compare(current_password, user.password);
        if (!valid) return res.status(400).json({ message: "Password lama salah" });

        // Hash password baru
        const hashed = await bcrypt.hash(new_password, 10);
        await pool.query("UPDATE users SET password = ? WHERE user_id = ?", [hashed, userId]);

        res.json({ message: "Password berhasil diubah" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});
// ==================================================================
// [BARU] MEMBER DASHBOARD API
// ==================================================================
router.get('/dashboard', auth, async (req, res) => {
    const user_id = req.user.id || req.user.user_id; 

    try {
        // 1. Ambil Data Profil (Poin & Max Borrow)
        const [profile] = await pool.query(
            `SELECT points, max_borrow FROM member_profiles WHERE user_id = ?`, 
            [user_id]
        );

        const points = profile.length ? profile[0].points : 0;
        const maxLoans = profile.length ? profile[0].max_borrow : 3;

        // 2. Hitung Peminjaman Aktif
        const [loans] = await pool.query(
            `SELECT COUNT(*) as active FROM loans 
             WHERE user_id = ? AND status = 'borrowed'`,
            [user_id]
        );

        // -------------------------------------------------------------
        // [PERBAIKAN LOGIKA DENDA]
        // Hitung (Total Denda Tercatat) DIKURANGI (Total yang Sudah Dibayar)
        // -------------------------------------------------------------
        
        // A. Total semua denda yang pernah didapat user
        const [[totalAssessed]] = await pool.query(
            `SELECT COALESCE(SUM(fine_amount), 0) as total 
             FROM loans WHERE user_id = ?`, 
            [user_id]
        );

        // B. Total semua pembayaran yang pernah dilakukan user
        const [[totalPaid]] = await pool.query(
            `SELECT COALESCE(SUM(amount), 0) as total 
             FROM fine_payments WHERE user_id = ?`, 
            [user_id]
        );

        // C. Sisa Tagihan Real
        let realUnpaidFines = totalAssessed.total - totalPaid.total;
        
        // Jaga-jaga agar tidak minus (jika ada kesalahan data lama)
        if (realUnpaidFines < 0) realUnpaidFines = 0;

        res.json({
            points: points,
            activeLoans: loans[0].active,
            maxLoans: maxLoans,
            unpaidFines: realUnpaidFines // Mengirim nilai yang sudah bersih
        });

    } catch (err) {
        console.error("Dashboard Error:", err);
        res.status(500).json({ message: "Gagal memuat dashboard member" });
    }
});

// ==================================================================
// ADMIN ROUTES (Kode Admin Lama Tetap Ada di Bawah Sini)
// ==================================================================

// Get All Members
router.get("/", auth, admin, async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT user_id, name, email, status, created_at 
            FROM users WHERE role = 'member' ORDER BY created_at DESC
        `);
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Get Member Detail
router.get("/:id", auth, admin, async (req, res) => {
    try {
        const [[user]] = await pool.query(`
            SELECT u.user_id, u.name, u.email, u.status, u.created_at, mp.points, mp.phone, mp.address, mp.national_id
            FROM users u LEFT JOIN member_profiles mp ON u.user_id = mp.user_id
            WHERE u.user_id = ?
        `, [req.params.id]);

        if (!user) return res.status(404).json({ message: "User not found" });

        const [borrow_history] = await pool.query(`
            SELECT l.loan_id, b.title, l.loan_date, l.due_date, l.return_date, l.fine_amount 
            FROM loans l 
            LEFT JOIN copies c ON l.copy_id = c.copy_id
            LEFT JOIN ebooks e ON l.ebook_id = e.ebook_id
            JOIN books b ON (c.book_id = b.book_id OR e.book_id = b.book_id OR l.book_id = b.book_id)
            WHERE l.user_id = ? ORDER BY l.loan_date DESC
        `, [req.params.id]);

        user.borrow_history = borrow_history;
        res.json(user);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Status Updates
router.put("/:id/activate", auth, admin, async (req, res) => {
    await pool.query(`UPDATE users SET status = 'active' WHERE user_id = ?`, [req.params.id]);
    res.json({ message: "User activated" });
});

router.put("/:id/suspend", auth, admin, async (req, res) => {
    await pool.query(`UPDATE users SET status = 'suspended' WHERE user_id = ?`, [req.params.id]);
    res.json({ message: "User suspended" });
});

router.put("/:id/unsuspend", auth, admin, async (req, res) => {
    await pool.query(`UPDATE users SET status = 'active' WHERE user_id = ?`, [req.params.id]);
    res.json({ message: "User unsuspended" });
});

router.put("/:id/reset-password", auth, admin, async (req, res) => {
    const { new_password } = req.body;
    const hashed = await bcrypt.hash(new_password, 10);
    await pool.query("UPDATE users SET password = ? WHERE user_id = ?", [hashed, req.params.id]);
    res.json({ message: "Password reset successful" });
});

router.delete("/:id", auth, admin, async (req, res) => {
    await pool.query("DELETE FROM users WHERE user_id = ?", [req.params.id]);
    res.json({ message: "User deleted" });
});

module.exports = router;