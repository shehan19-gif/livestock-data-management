const Issue = require("../models/Issue");
const Farm = require("../models/Farm");

// Create issue

const createIssue = async (req, res) => {
    try {

        const {
            farmerId,
            recordedDate,
            environmentIssue,
            otherIssue,
            description
        } = req.body;

        // Validate required fields

        if (!farmerId || !recordedDate || !environmentIssue || !otherIssue) {
            return res.status(400).json({
                success: false,
                message: "Farm ID, Recorded Date, Environment Issue and Other Issue are required."
            });
        }

        // Check farmer exists
        
        const farmer = await Farm.findById(farmerId);

        if (!farmer) {
            return res.status(404).json({
                success: false,
                message: "Please select a registered farmer before recording an issue."
            });
        }

        if (environmentIssue === "No" && otherIssue === "No") {
            return res.status(400).json({
                success: false,
                message: "At least one issue type must be marked as Yes."
            });
        }

        const issue = await Issue.create({
            farmerId,
            technicianId: req.user.id,
            recordedDate,
            environmentIssue,
            otherIssue,
            description
        });

        return res.status(201).json({
            success: true,
            message: "Issue recorded successfully.",
            data: issue
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while recording issue."
        });

    }
};

// Get all issues

const getAllIssues = async (req, res) => {
    try {

        const issues = await Issue.find()
        .populate("farmerId", "farmerName farmRegNumber gsDivision")
        .populate("technicianId", "username role")
        .sort({ recordedDate: -1 });

        return res.status(200).json({
            success: true,
            data: issues
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while fetching issues."
        });

    }
};

// Get issues by farmer

const getIssuesByFarmer = async (req, res) => {
    try {

        const farmer = await Farm.findById(req.params.farmerId);

        if (!farmer) {
            return res.status(404).json({
                success: false,
                message: "Farmer not found."
            });
        }

        const issues = await Issue.find({ farmerId: req.params.farmerId })
        .populate("farmerId", "farmerName farmRegNumber gsDivision")
        .populate("technicianId", "username role")
        .sort({ recordedDate: -1 });

        if (issues.length === 0) {
            return res.status(404).json({
                success: false,
                message: "No issues found for this farmer."
            });
        }

        return res.status(200).json({
            success: true,
            data: issues
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while fetching issues."
        });

    }
};

// Get single issue

const getIssueById = async (req, res) => {
    try {

        const issue = await Issue.findById(req.params.id)
        .populate("farmerId", "farmerName farmRegNumber gsDivision")
        .populate("technicianId", "username role");

        if (!issue) {
            return res.status(404).json({
                success: false,
                message: "Issue not found"
            });
        }

        return res.status(200).json({
            success: true,
            data: issue
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while fetching issue"
        });

    }
};

// Search issues

const searchIssues = async (req, res) => {
    try {

        const {
            farmerId,
            environmentIssue,
            otherIssue,
            startDate,
            endDate
        } = req.query;

        const filter = {};

        if (farmerId) filter.farmerId = farmerId;
        if (environmentIssue) filter.environmentIssue = environmentIssue;
        if (otherIssue) filter.otherIssue = otherIssue;

        // Date range filter

        if (startDate || endDate) {
            filter.recordedDate = {};
            if (startDate) filter.recordedDate.$gte = new Date(startDate);
            if (endDate) filter.recordedDate.$lte = new Date(endDate);
        }

        const issues = await Issue.find(filter)
        .populate("farmerId", "farmerName farmRegNumber gsDivision")
        .populate("technicianId", "username role")
        .sort({ recordedDate: -1 });

        if (issues.length === 0) {
            return res.status(404).json({
                success: false,
                message: "No issues found matching the search criteria."
            });
        }

        return res.status(200).json({
            success: true,
            data: issues
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while searching issues."
        });

    }
};

// Update issue

const updateIssue = async (req, res) => {
    try {

        const issue = await Issue.findById(req.params.id);

        if (!issue) {
            return res.status(404).json({
                success: false,
                message: "Issue not found."
            });
        }

        const {
            recordedDate,
            environmentIssue,
            otherIssue,
            description
        } = req.body;

        const updateIssueFields = {};

        const newEnvironmentIssue = environmentIssue || issue.environmentIssue;
        const newOtherIssue = otherIssue || issue.otherIssue;

        if (newEnvironmentIssue === "No" && newOtherIssue === "No") {
            return res.status(400).json({
                success: false,
                message: "At least one issue type must be marked as Yes."
            });
        }

        if (recordedDate) updateIssueFields.recordedDate = recordedDate;
        if (environmentIssue) updateIssueFields.environmentIssue = environmentIssue;
        if (otherIssue) updateIssueFields.otherIssue = otherIssue;
        if (description) updateIssueFields.description = description;

        const updatedIssue = await Issue.findByIdAndUpdate(
            req.params.id,
            { $set: updateIssueFields },
            { returnDocument: "after", runValidators: true }
        );

        return res.status(200).json({
            success: true,
            message: "Issue updated successfully.",
            data: updatedIssue
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while updating issue."
        });

    }
};

// Delete issue

const deleteIssue = async (req, res) => {
    try {

        const issue = await Issue.findById(req.params.id);

        if (!issue) {
            return res.status(404).json({
                success: false, 
                message: "Issue not found."
            });
        }

        await issue.deleteOne();

        return res.status(200).json({
            success: true,
            message: "Issue deleted successfully."
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while deleting issue."
        });

    }
};

module.exports = {
    createIssue,
    getAllIssues,
    getIssuesByFarmer,
    getIssueById,
    searchIssues,
    updateIssue,
    deleteIssue
};