const AIRegister = require("../models/AIRegister");
const PregnancyTest = require("../models/PregnancyTest");
const Birth = require("../models/Birth");
const Animal = require("../models/Animal");
const Farm = require("../models/Farm");

// ========================
// AI Register
// ========================

// Create AI record
const createAI = async (req, res) => {
    try {

        const {
            animalId,
            farmerId,
            aiDate,
            aiCertificateNumber,
            numberPungawa,
            pastBirthDate,
            pastBirthHeiferType
        } = req.body;

        // Validate required fields
        if (!animalId || !farmerId || !aiDate || !aiCertificateNumber) {
            return res.status(400).json({
                success: false,
                message: "Animal ID, Farmer ID, AI Date, AI Certificate Number are required."
            });
        }
        
        // Check animal exists
        const animal = await Animal.findById(animalId);
        
        if (!animal) {
            return res.status(404).json({
                success: false,
                message: "Animal not found."
            });
        }

        // Check animal belongs to the given farmer
        if (animal.farmerId.toString() !== farmerId) {
            return res.status(400).json({
                success: false,
                message: "Animal does not belong to the selected farmer."
            });
        }

        // Check farm exists
        const farmer = await Farm.findById(farmerId);

        if (!farmer) {
            return res.status(404).json({
                success: false,
                message: "Farmer not found."
            });
        }

        // Validate pastBirthHeiferType if pastBirthDate provided
        if (pastBirthDate && !pastBirthHeiferType) {
            return res.status(400).json({
                success: false,
                message: "Past birth heifer type is required when past birth date is provided."
            });
        }

        const aiRecord = await AIRegister.create({
            animalId,
            farmerId,
            technicianId: req.user.id,
            aiDate,
            aiCertificateNumber,
            numberPungawa,
            pastBirthDate,
            pastBirthHeiferType
        });

        return res.status(201).json({
            success: true,
            message: "AI record created successfully.",
            data: aiRecord
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while creating AI record."
        });

    }
};

// Get all AI records
const getAllAI = async (req, res) => {
    try {

        const aiRecords = await AIRegister.find()
        .populate("animalId", "earMark name category breed")
        .populate("farmerId", "farmerName farmRegNumber")
        .populate("technicianId", "username role")
        .sort({ aiDate: -1 });

        return res.status(200).json({
            success: true,
            data: aiRecords
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while fetching AI records."
        });

    }
};

// Get AI records by animal
const getAIByAnimal = async (req, res) => {
    try {

        const animal = await Animal.findById(req.params.animalId);

        if (!animal) {
            return res.status(404).json({
                success: false,
                message: "Animal not found."
            });
        }

        const aiRecords = await AIRegister.find({ animalId: req.params.animalId })
        .populate("animalId", "earMark name category breed")
        .populate("farmerId", "farmerName farmRegNumber")
        .populate("technicianId", "username role")
        .sort({ aiDate: -1 });

        return res.status(200).json({
            success: true,
            data: aiRecords
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while fetching AI records."
        });

    }
};

// Get single AI record
const getAIById = async (req, res) => {
    try {

        const aiRecord = await AIRegister.findById(req.params.id)
        .populate("animalId", "earMark name category breed")
        .populate("farmerId", "farmerName farmRegNumber")
        .populate("technicianId", "username role");

        if (!aiRecord) {
            return res.status(404).json({
                success: false,
                message: "AI record not found."
            });
        }

        return res.status(200).json({
            success: true,
            data: aiRecord
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while fetching AI records."
        });

    }
};

// Update AI record
const updateAI = async (req, res) => {
    try {

        const aiRecord = await AIRegister.findById(req.params.id);

        if (!aiRecord) {
            return res.status(404).json({
                success: false,
                message: "AI record not found." });
        }

        const {
            aiDate,
            aiCertificateNumber,
            numberPungawa,
            pastBirthDate,
            pastBirthHeiferType
        } = req.body;

        const updateAIFields = {};

        // Validate pastBirthHeiferType if pastBirthDate provided
        if (pastBirthDate && !pastBirthHeiferType) {
            return res.status(400).json({
                success: false,
                message: "Past birth heifer type is required when past birth date is provided."
            });
        }

        // Update only provided fields
        if (aiDate) updateAIFields.aiDate = aiDate;
        if (aiCertificateNumber) updateAIFields.aiCertificateNumber = aiCertificateNumber;
        if (numberPungawa) updateAIFields.numberPungawa = numberPungawa;
        if (pastBirthDate) updateAIFields.pastBirthDate = pastBirthDate;
        if (pastBirthHeiferType) updateAIFields.pastBirthHeiferType = pastBirthHeiferType;

        const updatedAI = await AIRegister.findByIdAndUpdate(
            req.params.id,
            { $set: updateAIFields },
            { returnDocument: "after", runValidators: true }
        );

        return res.status(200).json({
            success: true,
            message: "AI record update successfully.",
            data: updatedAI
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while updating AI record."
        });

    }
};

// Delete AI record
const deleteAI = async (req, res) => {
    try {

        const aiRecord = await AIRegister.findById(req.params.id);

        if (!aiRecord) {
            return res.status(404).json({
                success: false,
                message: "AI record not found."
            });
        }

        // Delete linked pregnancy test and birth
        await PregnancyTest.deleteOne({ aiRegisteredId: req.params.id });
        await Birth.deleteOne({ aiRegisteredId: req.params.id });
        
        await aiRecord.deleteOne();

        return res.status(200).json({
            success: true,
            message: "AI record and linked records deleted successfully."
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while deleting AI record."
        });

    }
};

// ========================
// Pregnancy Test
// ========================

// Create pregnancy test
const createPregnancyTest = async (req, res) => {
    try {

        const { aiRegisteredId, testDate, status } = req.body;

        if (!aiRegisteredId || !testDate || !status) {
            return res.status(400).json({
                success: false,
                message: "AI Register Id, test date and status are required."
            });
        }

        // Check AI recor exixts
        const aiRecord = await AIRegister.findById(aiRegisteredId);

        if (!aiRecord) {
            return res.status(404).json({
                success: false,
                message: "AI record not found."
            });
        }

        // Check pregnancy test does not already exist for this AI
        const existing = await PregnancyTest.findOne({ aiRegisteredId });

        if (existing) {
            return res.status(409).json({
                success: false,
                message: "A pregnancy test already exists for this AI record."
            });
        }

        // Validate testDate is not before aiDate
        if (new Date(testDate) < new Date(aiRecord.aiDate)) {
            return res.status(400).json({
                success: false,
                message: "Test date cannot be earlier than the AI date."
            });
        }

        const pregnancyTest = await PregnancyTest.create({
            aiRegisteredId,
            animalId: aiRecord.animalId,
            testDate,
            status
        });

        return res.status(201).json({
            success: true,
            message: "Pregancy test recorded successfully.",
            data: pregnancyTest
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while recording pregnancy test."
        });

    }
};

// Get pregnancy test by AI record
const getPregnancyTestByAI = async (req, res) => {
    try {

        const pregnancyTest = await PregnancyTest.findOne({ aiRegisteredId: req.params.aiRegisteredId })
        .populate("aiRegisteredId", "aiDate aiCertificateNumber")
        .populate("animalId", "earMark name");

        if (!pregnancyTest) {
            return res.status(404).json({
                success: false,
                message: "No pregnancy test found for this AI record."
            });
        }

        return res.status(200).json({
            success: true,
            data: pregnancyTest
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while fetching pregnancy test."
        });

    }
};

// Update pregnancy test
const updatePregnancyTest = async (req, res) => {
    try {

        const pregnancyTest = await PregnancyTest.findById(req.params.id);

        if (!pregnancyTest) {
            return res.status(404).json({
                success: false,
                message: "Pregnancy test not found."
            });
        }

        const updatePregnancyTestFields = {};

        // Check if birth already recorded
        if (req.body.status === "NotPregnanat") {
            const birth = await Birth.findOne({ aiRegisteredId: pregnancyTest.aiRegisteredId });

            if (birth) {
                return res.status(400).json({
                    success: false,
                    message: "Cannot change status to not pregnant. A birth record already exists for this AI."
                });
            }
        }

        if (req.body.testDate) updatePregnancyTestFields.testDate = req.body.testDate;
        if (req.body.status) updatePregnancyTestFields.status = req.body.status;

        const updatedPregnancyTest = await PregnancyTest.findByIdAndUpdate(
            req.params.id,
            { $set: updatePregnancyTestFields },
            { returnDocument: "after", runValidators: true }
        );

        return res.status(200).json({
            success: true,
            message: "Pregnancy test updated successfully.",
            data: updatedPregnancyTest
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while updating pregnancy test."
        });

    }
};

// ========================
// Birth
// ========================

// Create birth
const createBirth = async (req, res) => {
    try {

        const { aiRegisteredId, birthDate, heiferType } = req.body;

        if (!aiRegisteredId || !birthDate || !heiferType) {
            return res.status(400).json({
                success: false,
                message: "AI regusterd id, birth date and heifer type are required."
            });
        }

        // Check AI record exists
        const aiRecord = await AIRegister.findById(aiRegisteredId);

        if (!aiRecord) {
            return res.status(404).json({
                success: false,
                message: "AI record not found."
            });
        }

        // Check pregnancy test exists and is pregnant
        const pregnancyTest = await PregnancyTest.findOne({ aiRegisteredId });

        if (!pregnancyTest) {
            return res.status(400).json({
                success: false,
                message: "Please record the pregnancy test result before entering birth details."
            });
        }

        if (pregnancyTest.status === "NotPregnant") {
            return res.status(400).json({
                success: false,
                message: "Birth cannot be recorded. Pregnancy test result is not pregnant."
            });
        }

        // Check birth does not already exist for this AI
        const existing = await Birth.findOne({ aiRegisteredId });

        if (existing) {
            return res.status(409).json({
                success: false,
                message: "A birth record already exist for this AI record."
            });
        }

        // Validate birthDate is not before aiDate
        if (new Date(birthDate) < new Date(aiRecord.aiDate)) {
            return res.status(400).json({
                success: false,
                message: "Birth date cannot be earlier than the AI date."
            });
        }

        const birth = await Birth.create({
            aiRegisteredId,
            animalId: aiRecord.animalId,
            birthDate,
            heiferType
        });

        return res.status(201).json({
            success: true,
            message: "Birth recorded successfully.",
            data: birth
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while recording birth."
        });

    }
};

// Get birth by AI record
const getBirthByAI = async (req, res) => {
    try {

        const birth = await Birth.findOne({ aiRegisteredId: req.params.aiRegisteredId })
        .populate("aiRegisteredId", "aiDate aiCertificateNumber")
        .populate("animalId", "earMark name");

        if (!birth) {
            return res.status(404).json({
                success: false,
                message: "No birth record found for this AI record."
            });
        }

        return res.status(200).json({
            success: true,
            data: birth
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while fetching birth record."
        });

    }
};

// Update birth
const updateBirth = async (req, res) => {
    try {

        const birth = await Birth.findById(req.params.id);

        if (!birth) {
            return res.status(404).json({
                success: false,
                message: "Birth record not found."
            });
        }

        const updateBirthFields = {};

        if (req.body.birthDate) updateBirthFields.birthDate = req.body.birthDate;
        if (req.body.heiferType) updateBirthFields.heiferType = req.body.heiferType;

        const updatedBirth = await Birth.findByIdAndUpdate(
            req.params.id,
            { $set: updateBirthFields },
            { returnDocument: "after", runValidators: true }
        );

        return res.status(200).json({
            success: true,
            message: "Birth record updated successfully.",
            data: birth
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while updating birth record."
        });

    }
};

module.exports = {
    // AI Register
    createAI,
    getAllAI,
    getAIByAnimal,
    getAIById,
    updateAI,
    deleteAI,

    // Pregnancy Test
    createPregnancyTest,
    getPregnancyTestByAI,
    updatePregnancyTest,

    // Birth
    createBirth,
    getBirthByAI,
    updateBirth
};