const express = require("express");
const auth = require("../middleware/auth");
const role = require("../middleware/role");
const {
    createUser,
    getAllUsers,
    getUserById,
    updateUser,
    deleteUser
} = require("../controllers/userController");

const router = express.Router();

router.post("/create", auth, role("Admin"), createUser);
router.get("/", auth, role("Admin"), getAllUsers);
router.get("/:id", auth, role("Admin"), getUserById);
router.put("/update/:id", auth, role("Admin"), updateUser);
router.delete("/delete/:id", auth, role("Admin"), deleteUser);

module.exports = router;