const express = require('express');
const router = express.Router();
const pool = require('../db');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const sendNotification = require('../utils/notify'); // Integrasi Notifikasi

// =================================================
// 1. ADMIN: LIVE SEARCH MEMBER (Ringkas)
// =================================================
router.get('/search', auth, admin, async (req, res) => {
    const { keyword } = req.query; 

    // Jika kosong, return empty array
    if (!keyword) return res.json([]);

    try {
        // Cari user yang namanya mirip keyword
        // Dan hitung sisa hutang mereka secara langsung di query ini
        const query = `
            SELECT 
                u.user_id, u.name, u.email, mp.member_code,
                (
                    SELECT COALESCE(SUM(l.fine_amount), 0)
                    FROM loans l WHERE l.user_id = u.user_id
                ) - (
                    SELECT COALESCE(SUM(fp.amount), 0)
                    FROM fine_payments fp WHERE fp.user_id = u.user_id
                ) AS remaining_debt
            FROM users u
            LEFT JOIN member_profiles mp ON u.user_id = mp.user_id
            WHERE (u.name LIKE ? OR mp.member_code LIKE ?) AND u.role = 'member'
            LIMIT 10
        `;

        const [users] = await pool.query(query, [`%${keyword}%`, `%${keyword}%`]);
        res.json(users);

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// =================================================
// 2. ADMIN: GET DETAIL & FINES PER MEMBER
// =================================================
router.get('/detail/:userId', auth, admin, async (req, res) => {
    try {
        const userId = req.params.userId;

        // Ambil Profil Member
        const [[member]] = await pool.query(`
            SELECT u.user_id, u.name, u.email, mp.member_code 
            FROM users u 
            LEFT JOIN member_profiles mp ON u.user_id = mp.user_id 
            WHERE u.user_id = ?`, [userId]);

        if (!member) return res.status(404).json({ message: "Member tidak ditemukan" });

        // Ambil Rincian Denda yang BELUM LUNAS
        const [fines] = await pool.query(`
            SELECT 
                l.loan_id, l.return_date, l.fine_amount, 
                b.title,
                COALESCE(SUM(fp.amount), 0) as total_paid
            FROM loans l
            JOIN copies c ON l.copy_id = c.copy_id
            JOIN books b ON c.book_id = b.book_id
            LEFT JOIN fine_payments fp ON l.loan_id = fp.loan_id
            WHERE l.user_id = ? AND l.fine_amount > 0
            GROUP BY l.loan_id
            HAVING total_paid < l.fine_amount
        `, [userId]);

        res.json({ member, unpaid_fines: fines });

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// =================================================
// 3. ADMIN: BAYAR DENDA (MANUAL CASH)
// =================================================
router.post('/pay', auth, admin, async (req, res) => {
    const { loan_id, user_id, amount } = req.body;

    try {
        await pool.query(`
            INSERT INTO fine_payments (loan_id, user_id, amount, method, paid_at)
            VALUES (?, ?, ?, 'cash', NOW())
        `, [loan_id, user_id, amount]);

        // Kirim Notifikasi ke Member
        sendNotification(user_id, 'fine', `Pembayaran denda tunai sebesar Rp ${amount} telah diterima oleh petugas.`);

        res.json({ message: "Pembayaran denda berhasil dicatat!" });

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// =================================================
// 4. MEMBER: LIHAT TAGIHAN SAYA
// =================================================
router.get('/my-fines', auth, async (req, res) => {
    try {
        const userId = req.user.id;

        const [rows] = await pool.query(`
            SELECT 
                l.loan_id, 
                b.title, 
                l.return_date, 
                l.fine_amount,
                COALESCE(SUM(fp.amount), 0) as total_paid
            FROM loans l
            JOIN copies c ON l.copy_id = c.copy_id
            JOIN books b ON c.book_id = b.book_id
            LEFT JOIN fine_payments fp ON l.loan_id = fp.loan_id
            WHERE l.user_id = ? AND l.fine_amount > 0
            GROUP BY l.loan_id
            HAVING total_paid < l.fine_amount
        `, [userId]);

        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// =================================================
// 5. MEMBER: BAYAR ONLINE (SIMULASI)
// =================================================
router.post('/pay-online', auth, async (req, res) => {
    const userId = req.user.id;
    const { loan_id, amount, method } = req.body; 

    try {
        const [loan] = await pool.query("SELECT * FROM loans WHERE loan_id = ? AND user_id = ?", [loan_id, userId]);
        
        if (loan.length === 0) {
            return res.status(403).json({ message: "Data pinjaman tidak valid" });
        }

        await pool.query(`
            INSERT INTO fine_payments (loan_id, user_id, amount, method, paid_at)
            VALUES (?, ?, ?, ?, NOW())
        `, [loan_id, userId, amount, method || 'online']);

        sendNotification(userId, 'fine', `Pembayaran denda Rp ${amount} via ${method || 'online'} berhasil.`);

        res.json({ message: "Pembayaran berhasil! Terima kasih." });

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;