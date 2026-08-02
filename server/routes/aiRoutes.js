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
router.post("/create", auth, role("Technician"), createAI);
router.get("/", auth, role("Technician"), getAllAI);
router.get("/animal/:animalId", auth, role("Technician"), getAIByAnimal);
router.get("/:id", auth, role("Technician"), getAIById);
router.put("/:id", auth, role("Technician"), updateAI);
router.delete("/:id", auth, role("Technician"), deleteAI);

// Pregnancy Test
router.post("/pregnancy", auth, role("Technician"), createPregnancyTest);
router.get("/pregnancy/:aiRegisteredId", auth, role("Technician"), getPregnancyTestByAI);
router.put("/pregnancy/:id", auth, role("Technician"), updatePregnancyTest);

// Birth
router.post("/birth", auth, role("Technician"), createBirth);
router.get("/birth/:aiRegisteredId", auth, role("Technician"), getBirthByAI);
router.put("/birth/:id", auth, role("Technician"), updateBirth);

module.exports = router;