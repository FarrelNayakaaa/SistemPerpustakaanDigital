const express = require('express');
const router = express.Router();
const pool = require('../db');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');

// GET ALL PUBLISHERS
router.get('/', async (req, res) => {
    try {
        const [rows] = await pool.query("SELECT * FROM publishers ORDER BY name ASC");
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ADD PUBLISHER
router.post('/', auth, admin, async (req, res) => {
    const { name, address } = req.body;
    try {
        await pool.query("INSERT INTO publishers (name, address) VALUES (?, ?)", [name, address]);
        res.json({ message: "Penerbit berhasil ditambahkan" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE PUBLISHER
router.delete('/:id', auth, admin, async (req, res) => {
    try {
        await pool.query("DELETE FROM publishers WHERE publisher_id = ?", [req.params.id]);
        res.json({ message: "Penerbit dihapus" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;