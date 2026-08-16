const Animal = require("../models/Animal");
const Farm = require("../models/Farm");

// Create animal
const createAnimal = async (req, res) => {
    try {

        const {
            farmId,
            earMark,
            name,
            birthDate,
            gender,
            category,
            breed,
            breedDetail
        } = req.body;

        // Validate required fields
        if (!farmId || !earMark || !name || !birthDate || !gender || !category) {
            return res.status(400).json({
                success: false,
                message: "Farm Id, ear mark, name, birth date, gender and category are required."
            });
        }

        // Check farmer exists
        const farmer = await Farm.findById(farmId);

        if (!farmer) {
            return res.status(404).json({
                success: false,
                message: "Please select a registered farmer before adding an animal."
            });
        }

        // Check duplicate earMark under same farmer
        const exsisting = await Animal.findOne({ farmId, earMark });

        if (exsisting) {
            return res.status(409).json({
                success: false,
                message: "An animal with this ear mark already exists for this farmer."
            });
        }

        // Validate breedDetail only when breed is Hybrid
        if (breed === "Hybrid" && !breedDetail) {
            return res.status(400).json({
                success: false,
                message: "Breed detail (European or Indian) is required for Hybrid breed."
            });
        }

        if (breed === "Local" && breedDetail) {
            return res.status(400).json({
                success: false,
                message: "Breed detail is not applicable for Local breed."
            });
        }

        const animal = await Animal.create({
            farmId,
            userId: req.user.id,
            earMark,
            name,
            birthDate,
            gender,
            category,
            breed: breed === "Hybrid" ? "Hybrid" : breed === "Local" ? "Local" : undefined,
            breedDetail: breed === "Hybrid" ? breedDetail : undefined
        });

        return res.status(201).json({
            success: true,
            message: "Animal registered successfully.",
            data: animal
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while registering animal."
        });

    }
};

// Get all animals
const getAllAnimals = async (req, res) => {
    try {

        const animals = await Animal.find()
        .populate("farmId", "farmerName farmRegnumber gsDivision")
        .populate("userId", "username role")
        .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            data: animals
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while fetching animals."
        });

    }
};

// Get all animals by farmer
const getAnimalsByFarmer = async (req, res) => {
    try {

        const farmer = await Farm.findById(req.params.farmId);

        if (!farmer) {
            return res.status(404).json({
                success: false,
                message: "Farmer not found."
            });
        }

        const animals = await Animal.find({ farmId: req.params.farmId })
        .populate("farmId", "farmerName farmRegNumber")
        .populate("userId", "username role")
        .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            data: animals
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while fetching animals."
        });

    }
};

// Get single animal
const getAnimalById = async (req, res) => {
    try {

        const animal = await Animal.findById(req.params.id)
        .populate("farmId", "farmerName farmRegNumber gsDivision")
        .populate("userId", "username role");

        if (!animal) {
            return res.status(404).json({
                success: false,
                message: "Animal not found."
            });
        }

        return res.status(200).json({
            success: true,
            data: animal
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while fetching animal."
        });

    }
};

// Search animals
const searchAnimals = async (req, res) => {
    try {

        const { query, category, breed, farmId } = req.query;

        const filter = {};

        // Filter by farmer
        if (farmId) filter.farmId = farmId;

        // Filter by category
        if (category) filter.category = category;

        // Filter by breed
        if (breed) filter.breed = breed;

        // Search by earMark or name
        if (query) {
            filter.$or = [
                { earMark: { $regex: query, $options: "i" } },
                { name: { $regex: query, $options: "i" } }
            ]
        }

        const animals = await Animal.find(filter)
        .populate("farmId", "farmerName farmRegNumber gsDivision")
        .populate("userId", "username role")
        .sort({ createdAt: -1 });

        if (animals.length === 0) {
            return res.status(404).json({
                success: false,
                message: "No animals found matching the search criteria."
            });
        }

        return res.status(200).json({
            success: true,
            data: animals
        });

    } catch (err) {

        console.error(err);
        return res.sratus(500).json({
            success: false,
            message: "Server error while searching animals."
        });

    }
};

// Update animal
const updateAnimal = async (req, res) => {
    try {

        const animal = await Animal.findById(req.params.id);

        if (!animal) {
            return res.status(404).json({
                success: false,
                message: "Animal not found."
            });
        }

        const {
            name,
            birthDate,
            gender,
            category,
            breed,
            breedDetail
        } = req.body;

        // Validate breedDetail if breed is being updated
        if (breed === "Hybrid" && !breedDetail) {
            return res.status(400).json({
                success: false,
                message: "Breed detail (European or Indian) is required for Hybrid breed."
            });
        }

        if (breed === "Local") {
            animal.breedDetail = undefined;
        }

        if (name) animal.name = name;
        if (birthDate) animal.birthDate = birthDate;
        if (gender) animal.gender = gender;
        if (category) animal.category = category;

        if (breed) {
            animal.breed = breed;
            animal.breedDetail = breed === "Hybrid" ? breedDetail : undefined;
        }

        await animal.save();

        return res.status(200).json({
            success: true,
            message: "Animal updated successfully.",
            data: animal
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while updating animal."
        });

    }
};

// Delete animal
const deleteAnimal = async (req, res) => {
    try {

        const animal = await Animal.findById(req.params.id);

        if (!animal) {
            return res.status(404).json({
                success: false,
                message: "Animal not found."
            });
        }

        await animal.deleteOne();

        return res.status(200).json({
            success: true,
            message: "Animal deleted successfully."
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while deleting animal."
        });

    }
};

module.exports = {
    createAnimal,
    getAllAnimals,
    getAnimalsByFarmer,
    getAnimalById,
    searchAnimals,
    updateAnimal,
    deleteAnimal
};