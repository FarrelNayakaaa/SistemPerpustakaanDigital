const express = require('express');
const router = express.Router();

const ebookController = require('../controllers/ebookController');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const upload = require('../middleware/uploadEbook');

// MEMBER: Read Online & Download (GET Method)
router.get("/read/:bookId", auth, ebookController.readOnline);
router.get("/download/:bookId", auth, ebookController.downloadEbook);

// MEMBER: Get Detail
router.get("/detail/:bookId", auth, ebookController.getEbook);

// ADMIN: Manage Ebooks
router.post("/upload", auth, admin, upload.single("ebook"), ebookController.uploadEbook);
router.put("/update", auth, admin, upload.single("ebook"), ebookController.updateEbook);
router.delete("/delete/:ebook_id", auth, admin, ebookController.deleteEbook);
router.get("/list", auth, admin, ebookController.listEbooks);

module.exports = router;