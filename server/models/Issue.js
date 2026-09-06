const mongoose = require("mongoose");

const issueSchema = new mongoose.Schema({
    farmerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Farm",
        required: true
    },

    technicianId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    recordedDate: {
        type: Date,
        required: true
    },

    environmentIssue: {
        type: String,
        enum: ["Yes", "No"],
        required: true
    },

    otherIssue: {
        type: String,
        enum: ["Yes", "No"],
        required: true
    },

    description: {
        type: String,
        trim: true
    }
}, { timestamps: true });

module.exports = mongoose.model("Issue", issueSchema);