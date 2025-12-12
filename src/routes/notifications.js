const express = require('express');
const router = express.Router();
const pool = require('../db');
const auth = require('../middleware/auth');

// GET Notifikasi Saya
router.get('/', auth, async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT * FROM notifications 
            WHERE user_id = ? 
            ORDER BY created_at DESC 
            LIMIT 20
        `, [req.user.id]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Tandai Sudah Dibaca
router.put('/read-all', auth, async (req, res) => {
    try {
        await pool.query("UPDATE notifications SET is_read = 1 WHERE user_id = ?", [req.user.id]);
        res.json({ message: "Marked as read" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;