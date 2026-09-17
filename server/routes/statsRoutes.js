const express = require("express");
const auth = require("../middleware/auth");
const role = require("../middleware/role");
const {
    getTotalCounts,
    getDailyStats,
    getMonthlyStats,
    getYearlyStats,
    getBreedStats,
    getCategoryStats,
    getLocationStats,
    getDashboardSummary
} = require("../controllers/statsController");

const router = express.Router();

router.get("/totals", auth, role("Admin", "Technician"), getTotalCounts);
router.get("/daily", auth, role("Admin", "Technician"), getDailyStats);
router.get("/monthly", auth, role("Admin", "Technician"), getMonthlyStats);
router.get("/yearly", auth, role("Admin", "Technician"), getYearlyStats);
router.get("/breeds", auth, role("Admin", "Technician"), getBreedStats);
router.get("/categories", auth, role("Admin", "Technician"), getCategoryStats);
router.get("/locations", auth, role("Admin", "Technician"), getLocationStats);
router.get("/dashboard", auth, role("Admin", "Technician"), getDashboardSummary);

module.exports = router;