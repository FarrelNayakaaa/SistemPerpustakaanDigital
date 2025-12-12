const multer = require('multer');
const path = require('path');

// Konfigurasi Penyimpanan
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        if (file.fieldname === 'cover_image') {
            cb(null, 'uploads/covers/');
        } else if (file.fieldname === 'ebook_file') {
            cb(null, 'uploads/ebooks/');
        }
    },
    filename: (req, file, cb) => {
        // Nama file unik: timestamp + angka acak + ekstensi asli
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

// Filter Tipe File
const fileFilter = (req, file, cb) => {
    if (file.fieldname === 'cover_image') {
        if (!file.mimetype.match(/^image\/(jpg|jpeg|png)$/)) {
            return cb(new Error('Hanya file gambar (JPG/PNG) yang diperbolehkan!'), false);
        }
    } else if (file.fieldname === 'ebook_file') {
        if (file.mimetype !== 'application/pdf') {
            return cb(new Error('Hanya file PDF yang diperbolehkan untuk E-book!'), false);
        }
    }
    cb(null, true);
};

const upload = multer({ 
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // Max 5MB
    fileFilter: fileFilter
});

module.exports = upload;