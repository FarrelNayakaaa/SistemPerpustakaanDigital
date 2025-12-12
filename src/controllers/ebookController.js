const path = require("path");
const fs = require("fs");
const pool = require("../db");

// Sesuaikan path ini dengan struktur folder Anda
// Jika controller ada di src/controllers, maka uploads ada di root/uploads
const EBOOK_DIR = path.join(__dirname, "../../uploads/ebooks/");

// ==========================
// GET DETAIL EBOOK (by book_id)
// ==========================
exports.getEbook = async (req, res) => {
  try {
    const { bookId } = req.params;
    const [rows] = await pool.query("SELECT * FROM ebooks WHERE book_id = ?", [bookId]);

    if (rows.length === 0) return res.status(404).json({ message: "E-book not found" });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ==========================
// LIST EBOOKS
// ==========================
exports.listEbooks = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT ebooks.*, books.title
      FROM ebooks
      JOIN books ON ebooks.book_id = books.book_id
    `);
    res.json({ ebooks: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ==========================
// READ ONLINE (Streaming)
// ==========================
exports.readOnline = async (req, res) => {
  try {
    const { bookId } = req.params;

    const [rows] = await pool.query("SELECT * FROM ebooks WHERE book_id = ?", [bookId]);

    if (rows.length === 0) return res.status(404).send("Ebook tidak ditemukan");

    const ebook = rows[0];

    // Cek Akses
    if (ebook.access_type === "restricted") {
       return res.status(403).send("Akses ebook ini dibatasi.");
    }

    const filePath = path.join(EBOOK_DIR, ebook.file_path);

    if (!fs.existsSync(filePath)) {
       return res.status(404).send("File fisik tidak ditemukan di server.");
    }

    // Header agar browser menampilkan file (bukan download)
    res.setHeader("Content-Type", ebook.mime_type || "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename="${ebook.file_path}"`);

    // Stream file
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);

  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
};

// ==========================
// DOWNLOAD
// ==========================
exports.downloadEbook = async (req, res) => {
  try {
    const { bookId } = req.params;

    const [rows] = await pool.query("SELECT * FROM ebooks WHERE book_id = ?", [bookId]);

    if (rows.length === 0) return res.status(404).send("Ebook tidak ditemukan");

    const ebook = rows[0];

    if (ebook.access_type !== "download") {
       return res.status(403).send("Ebook ini tidak diizinkan untuk didownload (Read Only).");
    }

    const filePath = path.join(EBOOK_DIR, ebook.file_path);

    if (!fs.existsSync(filePath)) {
       return res.status(404).send("File fisik tidak ditemukan.");
    }

    // Fungsi download express
    res.download(filePath, ebook.file_path);

  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
};

// ==========================
// UPLOAD (Admin)
// ==========================
exports.uploadEbook = async (req, res) => {
  try {
    const { book_id, access_type } = req.body;

    if (!req.file) return res.status(400).json({ message: "File eBook wajib diupload" });

    const fileName = req.file.filename;
    const fileSize = req.file.size;
    const mimeType = req.file.mimetype;

    const [existing] = await pool.query("SELECT * FROM ebooks WHERE book_id = ?", [book_id]);

    if (existing.length > 0) {
      // Hapus file yang baru diupload karena batal insert
      fs.unlinkSync(path.join(EBOOK_DIR, fileName));
      return res.status(400).json({ message: "E-book untuk buku ini sudah ada. Gunakan update." });
    }

    await pool.query(
      `INSERT INTO ebooks (book_id, file_path, file_size, access_type, mime_type)
       VALUES (?, ?, ?, ?, ?)`,
      [book_id, fileName, fileSize, access_type || "online", mimeType]
    );

    res.json({ message: "Ebook berhasil diupload!", file: fileName });

  } catch (err) {
    res.status(500).json({ message: "Upload gagal.", error: err.message });
  }
};

// ==========================
// UPDATE (Admin)
// ==========================
exports.updateEbook = async (req, res) => {
  try {
    const { ebook_id, access_type } = req.body;

    const [ebook] = await pool.query("SELECT * FROM ebooks WHERE ebook_id = ?", [ebook_id]);

    if (ebook.length === 0) return res.status(404).json({ message: "Ebook tidak ditemukan" });

    let fileName = ebook[0].file_path;
    let fileSize = ebook[0].file_size;
    let mimeType = ebook[0].mime_type;

    if (req.file) {
      // Hapus file lama
      const oldFile = path.join(EBOOK_DIR, fileName);
      if (fs.existsSync(oldFile)) fs.unlinkSync(oldFile);

      fileName = req.file.filename;
      fileSize = req.file.size;
      mimeType = req.file.mimetype;
    }

    await pool.query(
      `UPDATE ebooks SET file_path=?, file_size=?, access_type=?, mime_type=? 
       WHERE ebook_id=?`,
      [fileName, fileSize, access_type || ebook[0].access_type, mimeType, ebook_id]
    );

    res.json({ message: "Ebook berhasil diupdate!" });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ==========================
// DELETE (Admin)
// ==========================
exports.deleteEbook = async (req, res) => {
  try {
    const { ebook_id } = req.params;

    const [ebook] = await pool.query("SELECT * FROM ebooks WHERE ebook_id = ?", [ebook_id]);

    if (ebook.length === 0) return res.status(404).json({ message: "Ebook tidak ditemukan" });

    const filePath = path.join(EBOOK_DIR, ebook[0].file_path);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    await pool.query("DELETE FROM ebooks WHERE ebook_id = ?", [ebook_id]);

    res.json({ message: "Ebook berhasil dihapus!" });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};