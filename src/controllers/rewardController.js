const pool = require("../db");
const sendNotification = require('../utils/notify'); // Integrasi Notifikasi

// =======================
// LIST REWARD (Public/Member)
// =======================
exports.getRewards = async (req, res) => {
    try {
        const [rows] = await pool.query("SELECT * FROM rewards ORDER BY points_required ASC");
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// MEMBER: GET MY POINTS
exports.getMyPoints = async (req, res) => {
    const userId = req.user.id; 

    try {
        const [rows] = await pool.query(
            "SELECT points FROM member_profiles WHERE user_id = ?",
            [userId]
        );

        if (rows.length === 0) {
            return res.json({ points: 0 });
        }

        res.json({ points: rows[0].points });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
};

// =======================
// MEMBER: REDEEM REWARD
// =======================
exports.redeemReward = async (req, res) => {
    const rewardId = req.params.id;
    const userId = req.user.id; 

    try {
        const conn = await pool.getConnection();
        await conn.beginTransaction();

        try {
            // 1. Cek Data Hadiah (Lock row)
            const [reward] = await conn.query(
                "SELECT * FROM rewards WHERE reward_id = ? FOR UPDATE",
                [rewardId]
            );

            if (reward.length === 0) throw new Error("Hadiah tidak ditemukan");

            const pointsRequired = reward[0].points_required;

            // 2. Cek Poin User
            const [profile] = await conn.query(
                "SELECT points FROM member_profiles WHERE user_id = ? FOR UPDATE",
                [userId]
            );

            if (profile.length === 0) throw new Error("Profil member tidak ditemukan");
            
            if (profile[0].points < pointsRequired) {
                throw new Error("Poin Anda tidak cukup.");
            }

            // 3. Potong Poin
            await conn.query(
                "UPDATE member_profiles SET points = points - ? WHERE user_id = ?",
                [pointsRequired, userId]
            );

            // 4. Catat Klaim
            await conn.query(`
                INSERT INTO reward_claims (user_id, reward_id, status, claimed_at)
                VALUES (?, ?, 'pending', NOW())
            `, [userId, rewardId]);

            await conn.commit();
            
            // Opsional: Kirim notifikasi konfirmasi ke diri sendiri
            sendNotification(userId, 'reward', `Permintaan penukaran '${reward[0].name}' berhasil dikirim. Menunggu persetujuan Admin.`);

            res.json({ message: "Berhasil menukar poin! Silakan tunggu persetujuan petugas." });

        } catch (error) {
            await conn.rollback();
            if (error.message.includes("Poin") || error.message.includes("Hadiah")) {
                return res.status(400).json({ message: error.message });
            }
            throw error;
        } finally {
            conn.release();
        }

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Gagal memproses penukaran." });
    }
};

// =======================
// ADMIN: CRUD REWARDS
// =======================
exports.createReward = async (req, res) => {
    const { name, points_required, description } = req.body;
    try {
        await pool.query("INSERT INTO rewards (name, points_required, description) VALUES (?, ?, ?)", 
        [name, points_required, description]);
        res.json({ message: "Reward created" });
    } catch (err) { res.status(500).json({ error: err.message }); }
};

exports.updateReward = async (req, res) => {
    const { name, points_required, description } = req.body;
    try {
        await pool.query("UPDATE rewards SET name=?, points_required=?, description=? WHERE reward_id=?", 
        [name, points_required, description, req.params.id]);
        res.json({ message: "Reward updated" });
    } catch (err) { res.status(500).json({ error: err.message }); }
};

exports.deleteReward = async (req, res) => {
    try {
        await pool.query("DELETE FROM rewards WHERE reward_id=?", [req.params.id]);
        res.json({ message: "Reward deleted" });
    } catch (err) { res.status(500).json({ error: err.message }); }
};

// =======================
// ADMIN: APPROVAL CLAIMS
// =======================
exports.getRewardClaims = async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT c.claim_id, c.status, c.claimed_at, u.name AS user_name, u.email, r.name AS reward_name, r.points_required
            FROM reward_claims c
            JOIN users u ON c.user_id = u.user_id
            JOIN rewards r ON c.reward_id = r.reward_id
            ORDER BY c.claimed_at DESC
        `);
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
};

exports.approveClaim = async (req, res) => {
    try {
        // Ambil info user & reward dulu untuk pesan notifikasi
        const [[claim]] = await pool.query(`
            SELECT c.user_id, r.name as reward_name 
            FROM reward_claims c 
            JOIN rewards r ON c.reward_id = r.reward_id 
            WHERE c.claim_id=?`, 
            [req.params.id]
        );
        
        await pool.query("UPDATE reward_claims SET status='approved' WHERE claim_id=?", [req.params.id]);
        
        // KIRIM NOTIFIKASI
        if(claim) {
            sendNotification(claim.user_id, 'reward', `Selamat! Klaim hadiah '${claim.reward_name}' disetujui. Silakan ambil di meja petugas.`);
        }

        res.json({ message: "Claim approved" });
    } catch (err) { res.status(500).json({ error: err.message }); }
};

exports.rejectClaim = async (req, res) => {
    try {
        const [[claim]] = await pool.query(`
            SELECT c.user_id, r.name as reward_name 
            FROM reward_claims c 
            JOIN rewards r ON c.reward_id = r.reward_id 
            WHERE c.claim_id=?`, 
            [req.params.id]
        );
        
        // Update status jadi rejected
        await pool.query("UPDATE reward_claims SET status='rejected' WHERE claim_id=?", [req.params.id]);
        
        // TODO (Opsional): Kembalikan poin user jika direject logicnya
        
        // KIRIM NOTIFIKASI
        if(claim) {
            sendNotification(claim.user_id, 'reward', `Maaf, klaim hadiah '${claim.reward_name}' ditolak oleh Admin.`);
        }

        res.json({ message: "Claim rejected" });
    } catch (err) { res.status(500).json({ error: err.message }); }
};