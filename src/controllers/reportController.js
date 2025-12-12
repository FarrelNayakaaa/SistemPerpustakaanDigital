const pool = require('../db');

// 1. DASHBOARD SUMMARY (KARTU ATAS)
exports.getSummary = async (req, res) => {
    try {
        const conn = await pool.getConnection();
        try {
            // Total Buku (Judul)
            const [[books]] = await conn.query("SELECT COUNT(*) as total FROM books");
            
            // Total Anggota Active
            const [[members]] = await conn.query("SELECT COUNT(*) as total FROM users WHERE role = 'member' AND status = 'active'");
            
            // Peminjaman Aktif (Sedang dipinjam)
            const [[loans]] = await conn.query("SELECT COUNT(*) as total FROM loans WHERE status = 'borrowed'");
            
            // Total Denda Terkumpul (Dari yang sudah lunas/tercatat)
            const [[fines]] = await conn.query("SELECT SUM(fine_amount) as total FROM loans");
            
            // Total Reservasi Menunggu
            const [[reservations]] = await conn.query("SELECT COUNT(*) as total FROM reservations WHERE status = 'waiting'");

            res.json({
                total_books: books.total,
                total_members: members.total,
                active_loans: loans.total,
                total_fines: fines.total || 0,
                active_reservations: reservations.total
            });
        } finally {
            conn.release();
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// 2. BUKU POPULER (TOP 5)
exports.getPopularBooks = async (req, res) => {
    try {
        // Kita hitung berdasarkan frekuensi muncul di tabel loans
        // Support Fisik (via copies) dan Ebook (via ebooks)
        const [rows] = await pool.query(`
            SELECT b.title, b.isbn, COUNT(l.loan_id) AS borrow_count
            FROM loans l
            LEFT JOIN copies c ON l.copy_id = c.copy_id
            LEFT JOIN ebooks e ON l.ebook_id = e.ebook_id
            JOIN books b ON (c.book_id = b.book_id OR e.book_id = b.book_id OR l.book_id = b.book_id)
            GROUP BY b.book_id
            ORDER BY borrow_count DESC
            LIMIT 5
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// 3. STATISTIK BULANAN (GRAFIK)
exports.getMonthlyStats = async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT 
                DATE_FORMAT(loan_date, '%Y-%m') AS month,
                COUNT(*) AS total_borrowed
            FROM loans
            WHERE loan_date >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
            GROUP BY month
            ORDER BY month ASC
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// 4. DAFTAR KETERLAMBATAN (ACTIVE LATE USERS)
exports.getLateUsers = async (req, res) => {
    try {
        // Mencari user yang sedang meminjam (borrowed) TAPI due_date sudah lewat
        const [rows] = await pool.query(`
            SELECT 
                u.name, 
                u.email, 
                b.title, 
                l.due_date,
                DATEDIFF(NOW(), l.due_date) as days_late
            FROM loans l
            JOIN users u ON l.user_id = u.user_id
            LEFT JOIN copies c ON l.copy_id = c.copy_id
            LEFT JOIN ebooks e ON l.ebook_id = e.ebook_id
            JOIN books b ON (c.book_id = b.book_id OR e.book_id = b.book_id OR l.book_id = b.book_id)
            WHERE l.status = 'borrowed' AND l.due_date < NOW()
            ORDER BY days_late DESC
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};