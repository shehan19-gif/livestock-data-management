const express = require("express");
const auth = require("../middleware/auth");
const role = require("../middleware/role");
const {
    createUser,
    getAllUsers,
    getUserById,
    updateUser,
    deleteUser,
    reactivateUser
} = require("../controllers/userController");

const router = express.Router();

router.post("/create", auth, role("Admin"), createUser);
router.get("/", auth, role("Admin"), getAllUsers);
router.get("/:id", auth, role("Admin"), getUserById);
router.put("/update/:id", auth, role("Admin"), updateUser);
router.delete("/delete/:id", auth, role("Admin"), deleteUser);
router.patch("/reactivate/:id", auth, role("Admin"), reactivateUser);

module.exports = router;