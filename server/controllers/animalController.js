const Animal = require("../models/Animal");
const Farm = require("../models/Farm");
const AIRegister = require("../models/AIRegister");
const PregnancyTest = require("../models/PregnancyTest");
const Birth = require("../models/Birth");

// Create animal
const createAnimal = async (req, res) => {
    try {

        const {
            farmerId,
            earMark,
            name,
            birthDate,
            gender,
            category,
            breed,
            breedDetail
        } = req.body;

        // Validate required fields
        if (!farmerId || !earMark || !birthDate || !gender || !category) {
            return res.status(400).json({
                success: false,
                message: "Farm Id, ear mark, birth date, gender and category are required."
            });
        }

        // Check farmer exists
        const farmer = await Farm.findById(farmerId);

        if (!farmer) {
            return res.status(404).json({
                success: false,
                message: "Please select a registered farmer before adding an animal."
            });
        }

        // Check duplicate earMark under same farmer
        const exsisting = await Animal.findOne({ farmerId, earMark });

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
            farmerId,
            technicianId: req.user.id,
            earMark,
            name: name === "" ? "N/A" : name,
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
        .populate("farmerId", "farmerName farmRegNumber gsDivision")
        .populate("technicianId", "username role")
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

        const farmer = await Farm.findById(req.params.farmerId);

        if (!farmer) {
            return res.status(404).json({
                success: false,
                message: "Farmer not found."
            });
        }

        const animals = await Animal.find({ farmerId: req.params.farmerId })
        .populate("farmerId", "farmerName farmRegNumber")
        .populate("technicianId", "username role")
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
        .populate("farmerId", "farmerName farmRegNumber gsDivision")
        .populate("technicianId", "username role");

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

        const { query, category, breed, farmerId } = req.query;

        const filter = {};

        // Filter by farmer
        if (farmerId) filter.farmerId = farmerId;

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
        .populate("farmerId", "farmerName farmRegNumber gsDivision")
        .populate("technicianId", "username role")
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
        return res.status(500).json({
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

        const updateAnimalFields = {};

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

        if (name) updateAnimalFields.name = name;
        if (birthDate) updateAnimalFields.birthDate = birthDate;
        if (gender) updateAnimalFields.gender = gender;
        if (category) updateAnimalFields.category = category;

        if (breed) {
            updateAnimalFields.breed = breed;
            updateAnimalFields.breedDetail = breed === "Hybrid" ? breedDetail : undefined;
        }

        const updatedFields = await Animal.findByIdAndUpdate(
            req.params.id,
            { $set: updateAnimalFields },
            { returnDocument: "after", runValidators: true }
        );

        return res.status(200).json({
            success: true,
            message: "Animal updated successfully.",
            data: updatedFields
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

        await PregnancyTest.deleteMany({ animalId: animal._id });
        await Birth.deleteMany({ animalId: animal._id });
        await AIRegister.deleteMany({ animalId: animal._id });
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

