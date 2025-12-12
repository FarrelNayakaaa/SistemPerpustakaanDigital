const express = require("express");
const router = express.Router();
const pool = require("../db");
const auth = require("../middleware/auth");
const admin = require("../middleware/admin");


// CREATE COPY
router.post("/", auth, admin, async (req, res) => {
    const { book_id, barcode, status } = req.body;

    await pool.query(
        "INSERT INTO copies (book_id, barcode, status) VALUES (?, ?, ?)",
        [book_id, barcode, status]
    );

    res.json({ message: "Copy created" });
});


// LIST COPY PER BUKU
router.get("/book/:book_id", auth, admin, async (req, res) => {
    const [rows] = await pool.query(
        "SELECT * FROM copies WHERE book_id = ? ORDER BY copy_id ASC",
        [req.params.book_id]
    );
    res.json(rows);
});


// UPDATE COPY
router.put("/:copy_id", auth, admin, async (req, res) => {
    const { status } = req.body;

    await pool.query(
        "UPDATE copies SET status=? WHERE copy_id=?",
        [status, req.params.copy_id]
    );

    res.json({ message: "Copy updated" });
});


// DELETE COPY
router.delete("/:copy_id", auth, admin, async (req, res) => {
    await pool.query("DELETE FROM copies WHERE copy_id = ?", [req.params.copy_id]);
    res.json({ message: "Copy deleted" });
});

module.exports = router;
