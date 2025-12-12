const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const admin = require("../middleware/admin");
const rewardController = require("../controllers/rewardController");

// ===================================
// KHUSUS MEMBER (URUTAN PENTING)
// ===================================

// 1. Get My Points (Pastikan URL ini sesuai dengan frontend js)
router.get("/my-points", auth, rewardController.getMyPoints);

// 2. List Rewards
router.get("/", auth, rewardController.getRewards);

// 3. Redeem
router.post("/redeem/:id", auth, rewardController.redeemReward);


// ===================================
// KHUSUS ADMIN (CRUD & APPROVAL)
// ===================================

// 1. Get All Claims (Pindahkan ke atas agar tidak bentrok dengan :id)
router.get("/claims", auth, admin, rewardController.getRewardClaims);

// 2. Approve/Reject
router.put("/claims/:id/approve", auth, admin, rewardController.approveClaim);
router.put("/claims/:id/reject", auth, admin, rewardController.rejectClaim);

// 3. CRUD Items
router.post("/", auth, admin, rewardController.createReward);
router.put("/:id", auth, admin, rewardController.updateReward);
router.delete("/:id", auth, admin, rewardController.deleteReward);

module.exports = router;