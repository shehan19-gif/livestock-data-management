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

router.post("/create", auth, role("Technician"), createAnimal);
router.get("/", auth, role("Technician"), getAllAnimals);
router.get("/farmer/:farmerId", auth, role("Technician"), getAnimalsByFarmer);
router.get("/search", auth, role("Technician"), searchAnimals);
router.get("/:id", auth, role("Technician"), getAnimalById);
router.put("/:id", auth, role("Technician"), updateAnimal);
router.delete("/:id", auth, role("Technician"), deleteAnimal);

module.exports = router;