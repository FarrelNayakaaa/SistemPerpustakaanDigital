const express = require('express');
const router = express.Router();
const pool = require('../db');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');

// GET ALL CATEGORIES (Public)
router.get('/', async (req, res) => {
    try {
        const [rows] = await pool.query("SELECT * FROM categories ORDER BY name ASC");
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ADD CATEGORY (Admin)
router.post('/', auth, admin, async (req, res) => {
    const { name } = req.body;
    try {
        await pool.query("INSERT INTO categories (name) VALUES (?)", [name]);
        res.json({ message: "Kategori berhasil ditambahkan" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE CATEGORY (Admin)
router.delete('/:id', auth, admin, async (req, res) => {
    try {
        await pool.query("DELETE FROM categories WHERE category_id = ?", [req.params.id]);
        res.json({ message: "Kategori dihapus" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;