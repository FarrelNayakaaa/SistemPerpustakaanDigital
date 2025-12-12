const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Pastikan folder ada
const uploadDir = path.join(__dirname, "../../uploads/ebooks/");
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Setting penyimpanan
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        const ext = path.extname(file.originalname);
        const uniqueName = Date.now() + "-" + Math.round(Math.random() * 1e9) + ext;
        cb(null, uniqueName);
    }
});

// Validasi file
function fileFilter(req, file, cb) {
    const allowed = [
        "application/pdf",
        "application/epub+zip",
        "application/vnd.amazon.ebook"
    ];

    if (!allowed.includes(file.mimetype)) {
        return cb(new Error("File harus PDF atau EPUB."));
    }

    cb(null, true);
}

module.exports = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 100 * 1024 * 1024 // max 100 MB
    }
});
