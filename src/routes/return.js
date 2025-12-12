const express = require("express");
const router = express.Router();
const pool = require("../db");
const auth = require("../middleware/auth");
const admin = require("../middleware/admin");
const sendNotification = require('../utils/notify'); // <--- Import ini

// 1. PENGEMBALIAN BUKU FISIK (ADMIN)
router.post("/", auth, admin, async (req, res) => {
    const { copy_id, condition } = req.body; 

    if (!copy_id) return res.status(400).json({ message: "Copy ID / Barcode wajib diisi" });

    try {
        const conn = await pool.getConnection();
        await conn.beginTransaction();

        try {
            const [loan] = await conn.query(`
                SELECT loan_id, user_id, due_date 
                FROM loans WHERE copy_id = ? AND status = 'borrowed'
            `, [copy_id]);

            if (loan.length === 0) throw new Error("Buku ini tidak sedang dipinjam.");
            
            const loanData = loan[0];
            const returnDate = new Date();
            const dueDate = new Date(loanData.due_date);

            // Hitung Denda
            const DENDA_PER_HARI = 2000;
            let fineAmount = 0;
            const diffTime = returnDate - dueDate;
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

            if (diffDays > 0) fineAmount = diffDays * DENDA_PER_HARI;
            if (condition === 'damaged') fineAmount += 20000;
            if (condition === 'lost') fineAmount += 50000;

            // Tambah Poin
            let pointsAdded = 0;
            if (fineAmount === 0 && (condition === 'good' || !condition)) {
                pointsAdded = 10;
                await conn.query("UPDATE member_profiles SET points = points + ? WHERE user_id = ?", 
                    [pointsAdded, loanData.user_id]);
            }

            // Update Loans
            const finalStatus = (condition === 'lost') ? 'lost' : 'returned';
            await conn.query(`
                UPDATE loans SET return_date = NOW(), status = ?, fine_amount = ?, return_condition = ?
                WHERE loan_id = ?
            `, [finalStatus, fineAmount, condition || 'good', loanData.loan_id]);

            // Update Copies
            const copyStatus = (condition === 'lost') ? 'lost' : 'available';
            await conn.query(`UPDATE copies SET status = ? WHERE copy_id = ?`, [copyStatus, copy_id]);

            await conn.commit();

            // KIRIM NOTIFIKASI KE MEMBER
            const msg = `Buku telah dikembalikan. Kondisi: ${condition}. Denda: Rp ${fineAmount}. Poin: +${pointsAdded}`;
            sendNotification(loanData.user_id, 'system', msg);

            res.json({ 
                message: "Pengembalian berhasil diproses!", 
                data: { denda: fineAmount, poin_didapat: pointsAdded, status_akhir: finalStatus }
            });

        } catch (error) {
            await conn.rollback();
            throw error;
        } finally { conn.release(); }
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// 2. PENGEMBALIAN E-BOOK
router.post("/ebook", auth, async (req, res) => {
    const { loan_id } = req.body;
    const user_id = req.user.id; 

    try {
        const [result] = await pool.query(`
            UPDATE loans SET return_date = NOW(), status = 'returned' 
            WHERE loan_id = ? AND user_id = ? AND status = 'borrowed' AND ebook_id IS NOT NULL
        `, [loan_id, user_id]);

        if (result.affectedRows === 0) {
            return res.status(400).json({ message: "Gagal mengembalikan E-book" });
        }

        res.json({ message: "Akses E-book berhasil ditutup." });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// 3. GET ALL ACTIVE LOANS (Untuk Tabel Staff)
router.get("/active", auth, admin, async (req, res) => {
    try {
        // Ambil data peminjaman yang statusnya 'borrowed'
        // Join ke tabel users (untuk nama member) dan books (untuk judul)
        const [rows] = await pool.query(`
            SELECT 
                l.loan_id, 
                l.copy_id, 
                l.loan_date, 
                l.due_date,
                b.title, 
                b.cover,
                u.name AS member_name,
                mp.member_code
            FROM loans l
            JOIN copies c ON l.copy_id = c.copy_id
            JOIN books b ON c.book_id = b.book_id
            JOIN users u ON l.user_id = u.user_id
            LEFT JOIN member_profiles mp ON u.user_id = mp.user_id
            WHERE l.status = 'borrowed'
            ORDER BY l.due_date ASC
            LIMIT 50
        `);

        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;