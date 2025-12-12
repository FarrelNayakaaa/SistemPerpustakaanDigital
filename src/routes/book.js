const express = require("express");
const router = express.Router();

// Middlewares
const auth = require("../middleware/auth");
const admin = require("../middleware/admin");
const upload = require("../middleware/upload"); // Middleware multer yang baru Anda buat

// Controller
const bookController = require("../controllers/bookController");

// ===============================
// 📚 PUBLIC / MEMBER ROUTES
// ===============================

// Search books (Query Params: ?q=node&category=tech)
router.get("/search", bookController.searchBooks);

// Get All Books (Untuk tabel Admin, tapi bisa juga dipakai katalog)
// Kalau mau diproteksi admin, pindahkan ke bawah
router.get("/", bookController.getAllBooks); 

// Get book availability
router.get("/:id/availability", bookController.getBookAvailability);

// Get book detail (Harus paling bawah agar tidak bentrok dengan /search)
router.get("/:id", bookController.getBookDetail);


// ===============================
// 📘 ADMIN ROUTES (CRUD + UPLOAD)
// ===============================

// Create Book (Upload Cover & Ebook)
router.post("/", auth, admin, upload.fields([
    { name: 'cover_image', maxCount: 1 },
    { name: 'ebook_file', maxCount: 1 }
]), bookController.createBook);

// Delete Book
router.delete("/:id", auth, admin, bookController.deleteBook);

// Note: Jika ingin update, Anda perlu buat route PUT dan logic updateController
// router.put("/:id", auth, admin, upload.fields([...]), bookController.updateBook);

module.exports = router;