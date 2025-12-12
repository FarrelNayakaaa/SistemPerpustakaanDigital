const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const admin = require("../middleware/admin");
const reportController = require("../controllers/reportController");

// Semua route di sini dilindungi Auth + Admin

// GET /reports/summary
router.get("/summary", auth, admin, reportController.getSummary);

// GET /reports/popular
router.get("/popular", auth, admin, reportController.getPopularBooks);

// GET /reports/monthly
router.get("/monthly", auth, admin, reportController.getMonthlyStats);

// GET /reports/late
router.get("/late", auth, admin, reportController.getLateUsers);

module.exports = router;