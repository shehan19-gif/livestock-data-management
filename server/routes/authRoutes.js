const express = require("express");
const auth = require("../middleware/auth");
const { login, logout } = require("../controllers/authController");

const router = express.Router();

router.post("/login", login);
router.post("/logout", auth, logout);

module.exports = router;