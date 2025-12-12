const pool = require('../db');
const fs = require('fs');
const path = require('path');

// =======================================================
// PUBLIC / MEMBER FEATURES (SEARCH & DETAIL)
// =======================================================

exports.searchBooks = async (req, res) => {
  const { q, category, year, language, status, page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;

  try {
    let baseQuery = `
      SELECT 
        b.book_id, b.isbn, b.title, b.subtitle, b.year,
        b.languages, b.description, b.status, b.cover,
        GROUP_CONCAT(DISTINCT a.name) AS authors,
        GROUP_CONCAT(DISTINCT c.name) AS categories
      FROM books b
      LEFT JOIN book_authors ba ON b.book_id = ba.book_id
      LEFT JOIN authors a ON ba.author_id = a.author_id
      LEFT JOIN book_categories bc ON b.book_id = bc.book_id
      LEFT JOIN categories c ON bc.category_id = c.category_id
      WHERE 1=1
    `;

    let params = [];

    if (q) {
      baseQuery += ` AND (b.title LIKE ? OR b.isbn LIKE ? OR a.name LIKE ?)`;
      params.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
    if (category) {
      baseQuery += ` AND c.name LIKE ?`;
      params.push(`%${category}%`);
    }
    if (language) {
      baseQuery += ` AND b.languages LIKE ?`;
      params.push(`%${language}%`);
    }
    if (year) {
      baseQuery += ` AND b.year = ?`;
      params.push(year);
    }
    if (status) {
      baseQuery += ` AND b.status = ?`;
      params.push(status);
    }

    baseQuery += ` GROUP BY b.book_id LIMIT ? OFFSET ?`;
    params.push(Number(limit), Number(offset));

    const [rows] = await pool.query(baseQuery, params);

    res.json({
      page: Number(page),
      limit: Number(limit),
      results: rows.length,
      data: rows
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Gagal memproses pencarian", details: err.message });
  }
};

exports.getBookDetail = async (req, res) => {
  const { id } = req.params;

  try {
    // 1. GET BOOK MAIN DATA
    const [book] = await pool.query(
      `SELECT 
        b.book_id, b.isbn, b.title, b.subtitle, b.year, b.cover,
        b.pages, b.languages, b.description, b.status,
        p.publisher_id, p.name AS publisher_name, p.address AS publisher_address,
        b.created_at
      FROM books b
      LEFT JOIN publishers p ON b.publisher_id = p.publisher_id
      WHERE b.book_id = ?`,
      [id]
    );

    if (book.length === 0) return res.status(404).json({ error: "Buku tidak ditemukan" });

    const bookData = book[0];

    // 2. GET AUTHORS
    const [authors] = await pool.query(
      `SELECT a.author_id, a.name, a.bio FROM book_authors ba
       JOIN authors a ON ba.author_id = a.author_id WHERE ba.book_id = ?`, [id]
    );

    // 3. GET CATEGORIES
    const [categories] = await pool.query(
      `SELECT c.category_id, c.name FROM book_categories bc
       JOIN categories c ON bc.category_id = c.category_id WHERE bc.book_id = ?`, [id]
    );

    // 4. GET COPY AVAILABILITY
    const [copies] = await pool.query(
      `SELECT copy_id, barcode, location, status FROM copies WHERE book_id = ?`, [id]
    );

    // 5. GET EBOOK
    const [ebook] = await pool.query(
      `SELECT ebook_id, file_path, access_type FROM ebooks WHERE book_id = ?`, [id]
    );

    res.json({
      book: bookData,
      authors,
      categories,
      copies,
      ebook: ebook.length > 0 ? ebook[0] : null
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Gagal mengambil detail buku", details: err.message });
  }
};

exports.getBookAvailability = async (req, res) => {
    const { id } = req.params;
    try {
      const [copies] = await pool.query(
        `SELECT copy_id, barcode, location, status, added_at FROM copies WHERE book_id = ?`, [id]
      );
  
      if (copies.length === 0) {
        return res.json({
          book_id: id, total_copies: 0, available: 0, loaned: 0, 
          reserved: 0, lost: 0, maintenance: 0, active_reservations: 0, copies: []
        });
      }
  
      const statusCount = { available: 0, loaned: 0, reserved: 0, lost: 0, maintenance: 0 };
      copies.forEach(c => { statusCount[c.status] = (statusCount[c.status] || 0) + 1; });
  
      const [reservations] = await pool.query(
        `SELECT reservation_id, user_id, status FROM reservations WHERE book_id = ? AND status = 'waiting'`, [id]
      );
  
      res.json({
        book_id: id,
        total_copies: copies.length,
        available: statusCount.available,
        loaned: statusCount.loaned,
        reserved: statusCount.reserved,
        lost: statusCount.lost,
        maintenance: statusCount.maintenance,
        active_reservations: reservations.length,
        copies,
        reservation_queue: reservations
      });
  
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Gagal mengambil data ketersediaan", details: err.message });
    }
};

// =======================================================
// ADMIN FEATURES (CRUD & UPLOAD)
// =======================================================

// 1. GET ALL BOOKS (Table View)
exports.getAllBooks = async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT book_id, isbn, title, year, status, cover 
            FROM books ORDER BY created_at DESC
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// 2. CREATE BOOK (With Transaction & Uploads)
exports.createBook = async (req, res) => {
  // Tambahkan publisher_id dan category_id di input
  const { isbn, title, year, description, stock, publisher_id, category_id } = req.body;
  
  const coverPath = req.files['cover_image'] ? req.files['cover_image'][0].filename : null;
  const ebookPath = req.files['ebook_file'] ? req.files['ebook_file'][0].filename : null;

  try {
      const conn = await pool.getConnection();
      await conn.beginTransaction();

      try {
          // 1. Insert Metadata Buku (termasuk publisher_id)
          const [bookResult] = await conn.query(`
              INSERT INTO books (isbn, title, year, description, cover, publisher_id, created_at, status)
              VALUES (?, ?, ?, ?, ?, ?, NOW(), 'available')
          `, [isbn, title, year, description, coverPath, publisher_id || null]);

          const bookId = bookResult.insertId;

          // 2. Insert Kategori (Relasi ke tabel book_categories)
          if (category_id) {
              await conn.query(`
                  INSERT INTO book_categories (book_id, category_id) VALUES (?, ?)
              `, [bookId, category_id]);
          }

          // 3. Insert E-book
          if (ebookPath) {
              await conn.query(`
                  INSERT INTO ebooks (book_id, file_path, access_type)
                  VALUES (?, ?, 'online')
              `, [bookId, ebookPath]);
          }

          // 4. Insert Stok Fisik
          if (stock > 0) {
              for (let i = 0; i < stock; i++) {
                  const barcode = `B${bookId}-${Date.now()}-${i}`; 
                  await conn.query(`
                      INSERT INTO copies (book_id, barcode, status)
                      VALUES (?, ?, 'available')
                  `, [bookId, barcode]);
              }
          }

          await conn.commit();
          res.json({ message: "Buku berhasil ditambahkan!" });

      } catch (error) {
          await conn.rollback();
          throw error;
      } finally {
          conn.release();
      }

  } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Gagal menambah buku", error: err.message });
  }
};

// 3. DELETE BOOK
exports.deleteBook = async (req, res) => {
    const bookId = req.params.id;
    try {
        // (Opsional) Hapus file fisik cover & ebook dari folder uploads sebelum hapus DB
        // 1. Ambil data file
        const [files] = await pool.query(`
            SELECT b.cover, e.file_path 
            FROM books b 
            LEFT JOIN ebooks e ON b.book_id = e.book_id 
            WHERE b.book_id = ?`, [bookId]);

        if (files.length > 0) {
            const data = files[0];
            // Hapus Cover
            if (data.cover) {
                const p = path.join(__dirname, '../../uploads/covers/', data.cover);
                if (fs.existsSync(p)) fs.unlinkSync(p);
            }
            // Hapus PDF
            if (data.file_path) {
                const p = path.join(__dirname, '../../uploads/ebooks/', data.file_path);
                if (fs.existsSync(p)) fs.unlinkSync(p);
            }
        }

        // 2. Hapus dari DB (Cascade akan menghapus copies & ebooks row)
        await pool.query("DELETE FROM books WHERE book_id = ?", [bookId]);
        
        res.json({ message: "Buku dan file terkait berhasil dihapus" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
};