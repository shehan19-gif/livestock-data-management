const express = require("express");
const auth = require("../middleware/auth");
const role = require("../middleware/role");
const {
    createAI,
    getAllAI,
    getAIByAnimal,
    getAIById,
    updateAI,
    deleteAI,
    createPregnancyTest,
    getPregnancyTestByAI,
    updatePregnancyTest,
    createBirth,
    getBirthByAI,
    updateBirth
} = require("../controllers/aiController");

const router = express.Router();

// AI Register
router.post("/create", auth, role("Admin", "Technician"), createAI);
router.get("/", auth, role("Admin", "Technician"), getAllAI);
router.get("/animal/:animalId", auth, role("Admin", "Technician"), getAIByAnimal);
router.get("/:id", auth, role("Admin", "Technician"), getAIById);
router.put("/:id", auth, role("Admin", "Technician"), updateAI);
router.delete("/:id", auth, role("Admin", "Technician"), deleteAI);

// Pregnancy Test
router.post("/pregnancy", auth, role("Admin", "Technician"), createPregnancyTest);
router.get("/pregnancy/:aiRegisteredId", auth, role("Admin", "Technician"), getPregnancyTestByAI);
router.put("/pregnancy/:id", auth, role("Admin", "Technician"), updatePregnancyTest);

// Birth
router.post("/birth", auth, role("Admin", "Technician"), createBirth);
router.get("/birth/:aiRegisteredId", auth, role("Admin", "Technician"), getBirthByAI);
router.put("/birth/:id", auth, role("Admin", "Technician"), updateBirth);

module.exports = router;