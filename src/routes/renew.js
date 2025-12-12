const express = require("express");
const router = express.Router();
const pool = require("../db");
const auth = require("../middleware/auth");

const MAX_RENEW = 2;
const RENEW_DAYS = 7;

router.post("/", auth, async (req, res) => {
    const { transaction_id } = req.body;
    const user_id = req.user.id;

    if (!transaction_id) {
        return res.status(400).json({ message: "transaction_id required" });
    }

    try {
        const conn = await pool.getConnection();

        // 1. Ambil transaksi
        const [trx] = await conn.query(
            `SELECT * FROM borrow_transactions 
             WHERE id = ? AND user_id = ?`,
            [transaction_id, user_id]
        );

        if (!trx.length) {
            conn.release();
            return res.status(404).json({ message: "Transaction not found or not yours" });
        }

        const t = trx[0];

        // 2. Cek status
        if (t.status !== "borrowed") {
            conn.release();
            return res.status(400).json({ message: "Cannot renew. Book not currently borrowed." });
        }

        // 3. Cek apakah sudah telat
        const now = new Date();
        const due = new Date(t.due_date);

        if (now > due) {
            conn.release();
            return res.status(400).json({ message: "Book is overdue. Please return first." });
        }

        // 4. Cek apakah sudah mencapai limit
        if (t.renew_count >= MAX_RENEW) {
            conn.release();
            return res.status(400).json({ message: "Maximum renew limit reached." });
        }

        // 5. Cek apakah ada reservation lain
        const [reserve] = await conn.query(
            `SELECT * FROM reservations 
             WHERE book_id = ? AND status = 'waiting'
             ORDER BY reserved_at ASC 
             LIMIT 1`,
            [t.book_id]
        );

        if (reserve.length > 0 && reserve[0].user_id !== user_id) {
            conn.release();
            return res.status(400).json({ message: "Book is reserved by another member. Cannot renew." });
        }

        // 6. Hitung due_date baru
        const newDueDate = new Date(t.due_date);
        newDueDate.setDate(newDueDate.getDate() + RENEW_DAYS);

        // 7. Update transaction
        await conn.query(
            `UPDATE borrow_transactions
             SET renew_count = renew_count + 1,
                 due_date = ?,
                 status = 'renewed'
             WHERE id = ?`,
            [newDueDate, transaction_id]
        );

        conn.release();

        return res.json({
            message: "Loan renewed successfully",
            new_due_date: newDueDate,
            renew_count: t.renew_count + 1
        });

    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "Renew failed", error: err.message });
    }
});

module.exports = router;
