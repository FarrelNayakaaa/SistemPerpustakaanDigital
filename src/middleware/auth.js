const jwt = require("jsonwebtoken");

module.exports = function(req, res, next) {
    // 1. Cek token dari Header (Untuk fetch API biasa)
    let token = req.headers.authorization?.split(" ")[1];

    // 2. Cek token dari URL Query Parameter (Khusus untuk Read/Download Ebook di tab baru)
    // Contoh URL: /ebooks/read/1?token=eyJhbG...
    if (!token && req.query.token) {
        token = req.query.token;
    }

    if (!token) return res.status(401).json({ message: "Unauthorized: Token required" });

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Standarisasi struktur user
        req.user = {
            id: decoded.user_id,     
            role: decoded.role,
            name: decoded.name
        };

        next();
    } catch (err) {
        return res.status(401).json({ message: "Invalid Token" });
    }
};