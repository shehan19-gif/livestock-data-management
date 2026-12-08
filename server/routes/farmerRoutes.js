const express = require("express");
const auth = require("../middleware/auth");
const role = require("../middleware/role");
const {
    createFarmer,
    getAllFarmers,
    getFarmerById,
    searchFarmers,
    updateFarmer,
    deleteFarmer
} = require("../controllers/farmerController");

const router = express.Router();

router.post("/create", auth, role("Admin", "Technician"), createFarmer);
router.get("/", auth, role("Admin", "Technician"), getAllFarmers);
router.get("/search", auth, role("Admin", "Technician"), searchFarmers);
router.get("/:id", auth, role("Admin", "Technician"), getFarmerById);
router.put("/:id", auth, role("Admin", "Technician"), updateFarmer);
router.delete("/:id", auth, role("Admin", "Technician"), deleteFarmer);

module.exports = router;