const expresss = require("express");
const auth = require("../middleware/auth");
const role = require("../middleware/role");
const {
    createAnimal,
    getAllAnimals,
    getAnimalsByFarmer,
    getAnimalById,
    searchAnimals,
    updateAnimal,
    deleteAnimal
} = require("../controllers/animalController");

const router = expresss.Router();

router.post("/create", auth, role("Admin", "Technician"), createAnimal);
router.get("/", auth, role("Admin", "Technician"), getAllAnimals);
router.get("/farmer/:farmerId", auth, role("Admin", "Technician"), getAnimalsByFarmer);
router.get("/search", auth, role("Admin", "Technician"), searchAnimals);
router.get("/:id", auth, role("Admin", "Technician"), getAnimalById);
router.put("/:id", auth, role("Admin", "Technician"), updateAnimal);
router.delete("/:id", auth, role("Admin", "Technician"), deleteAnimal);

module.exports = router;