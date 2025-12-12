const pool = require('../db');

const sendNotification = async (userId, type, message) => {
    try {
        await pool.query(
            `INSERT INTO notifications (user_id, type, message, is_read, created_at) 
             VALUES (?, ?, ?, 0, NOW())`,
            [userId, type, message]
        );
    } catch (err) {
        console.error("Gagal kirim notifikasi:", err);
    }
};

module.exports = sendNotification;