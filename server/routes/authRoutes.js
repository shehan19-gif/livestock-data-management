const express = require("express");
const auth = require("../middleware/auth");
const role = require("../middleware/role");
const {
    login,
    logout,
    forgotPassword,
    resetPasswordByAdmin,
    changePassword,
    getPendingResetRequests
} = require("../controllers/authController");

const router = express.Router();

// Public
router.post("/login", login);
router.post("/forgot-password", forgotPassword);

// Logged in user
router.post("/logout", auth, logout);
router.put("/change-password", auth, changePassword);

// Admin only
router.get("/reset-requests", auth, role("Admin"), getPendingResetRequests);
router.put("/reset-password", auth, role("Admin"), resetPasswordByAdmin);

module.exports = router;