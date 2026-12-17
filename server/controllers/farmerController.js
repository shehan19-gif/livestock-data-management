const bcrypt = require("bcryptjs");
const Farm = require("../models/Farm");
const Animal = require("../models/Animal");
const Issue = require("../models/Issue");

// Create farmer
const createFarmer = async (req, res) => {
    try {

        const {
            farmRegNumber,
            farmerName,
            nicNumber,
            address,
            telephoneNumber,
            district,
            divisionalSecretariat,
            veterinaryDivision,
            gsDivision,
            animals
        } = req.body;

        // Validate required fields
        if (
            !farmRegNumber ||
            !farmerName ||
            !nicNumber ||
            !address ||
            !telephoneNumber ||
            !district ||
            !divisionalSecretariat ||
            !veterinaryDivision ||
            !gsDivision ||
            !animals
        ) {
            return res.status(400).json({
                success: false,
                message: "All required fields must be filled."
            });
        }

        // Validate telephone number format
        const phoneRegex = /^[0-9]{10}$/;
        
        if (!phoneRegex.test(telephoneNumber)) {
            return res.status(400).json({
                success: false,
                message: "Telephone number must be 10 digits."
            });
        }

        // Check duplicate farm registration number
        const existingFarm = await Farm.findOne({ farmRegNumber });
        
        if (existingFarm) {
            return res.status(409).json({
                success: false,
                message: "A farmer with this registration number already exists."
            });
        }

        // Check duplicate NIC
        const existingNIC = await Farm.findOne({ nicNumber });
        
        if (existingNIC) {
            return res.status(409).json({
                success: false,
                message: "A farmer with this NIC already exists."
            });
        }

        // Create farmer
        const farmer = await Farm.create({
            technicianId: req.user.id,
            farmRegNumber,
            farmerName,
            nicNumber,
            address,
            telephoneNumber,
            district,
            divisionalSecretariat,
            veterinaryDivision,
            gsDivision,
            animals: animals || {}
        });

        return res.status(200).json({
            success: true,
            message: "Farmer registered successfully.",
            data: farmer
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while registering farmer."
        });

    }
};

// Get all farmers
const getAllFarmers = async (req, res) => {
    try {

        const farmers = await Farm.find().populate("technicianId", "username role").sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            data: farmers
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while fetching farmers."
        });

    }
};

// Get single farmer
const getFarmerById = async (req, res) => {
    try {

        const farmer = await Farm.findById(req.params.id).populate("technicianId", "username role");
        
        if (!farmer) {
            return res.status(404).json({
                success: false,
                message: "Farmer not found."
            });
        }

        return res.status(200).json({
            success: true,
            data: farmer
        });


    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while fetching farmer."
        });

    }
};

// Search farmers
const searchFarmers = async (req, res) => {
    try {

        const { query } = req.query;

        if (!query) {
            return res.status(400).json({
                success: false,
                message: "Search query is required."
            });
        }

        const farmers = await Farm.find({
            $or: [
                { farmerName: { $regex: query, $options: "i" } },
                { farmRegNumber: { $regex: query, $options: "i" } },
                { nicNumber: { $regex: query, $options: "i" } },
                { gsDivision: { $regex: query, $options: "i" } },
                { district: { $regex: query, $options: "i" } }
            ]
        }).populate("technicianId", "username role");

        if (farmers.length === 0) {
            return res.status(404).json({
                success: false,
                message: "No farmers found matching the search criteria"
            });
        }

        return res.status(200).json({
            success: true,
            data: farmers
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while searching farmers."
        });

    }
};

// Update farmer
const updateFarmer = async (req, res) => {
    try {

        const farmer = await Farm.findById(req.params.id);

        if (!farmer) {
            return res.status(404).json({
                success: false,
                message: "Farmer not found."
            });
        }

        const {
            farmerName,
            address,
            telephoneNumber,
            district,
            divisionalSecretariat,
            veterinaryDivision,
            gsDivision,
            animals
        } = req.body;

        const updateFarmer = {};

        // Validate telephone number
        if (telephoneNumber) {
            const phoneRegex = /^[0-9]{10}$/;

            if (!phoneRegex.test(telephoneNumber)) {
                return res.status(400).json({
                    success: false,
                    message: "Telephone number must be 10 digits."
                });
            }

        }

        // Update only provided fields
        if (farmerName) updateFarmer.farmerName = farmerName;
        if (address) updateFarmer.address = address;
        if (telephoneNumber) updateFarmer.telephoneNumber = telephoneNumber;
        if (district) updateFarmer.district = district;
        if (divisionalSecretariat) updateFarmer.divisionalSecretariat = divisionalSecretariat;
        if (veterinaryDivision) updateFarmer.veterinaryDivision = veterinaryDivision;
        if (gsDivision) updateFarmer.gsDivision = gsDivision;
        if (animals) updateFarmer.animals = animals;

        const updatedFields = await Farm.findByIdAndUpdate(
            req.params.id,
            { $set: updateFarmer },
            { returnDocument: "after", runValidators: true }
        );

        return res.status(200).json({
            success: true,
            message: "Farmer updated successfully.",
            data: updatedFields
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while updating farmer."
        });

    }
};

// Delete farmer
const deleteFarmer = async (req, res) => {
    try {

        const farmer = await Farm.findById(req.params.id);

        if (!farmer) {
            return res.status(404).json({
                success: false,
                message: "Farmer not found."
            });
        }

        const animalCount = await Animal.countDocuments({ farmerId: farmer._id });
        const issueCount  = await Issue.countDocuments({ farmerId: farmer._id });
        
        if (animalCount > 0 || issueCount > 0) {
            return res.status(409).json({
                success: false,
                message: `This farm still has ${animalCount} animal(s) and ${issueCount} issue record(s). Delete them first.`
            });
        }

        await farmer.deleteOne();

        return res.status(200).json({
            success: true,
            message: "Farmer deleted successfully."
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while deleting farmer."
        });

    }
};

module.exports = {
    createFarmer,
    getAllFarmers,
    getFarmerById,
    searchFarmers,
    updateFarmer,
    deleteFarmer,
};