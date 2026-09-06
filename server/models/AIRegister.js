const mongoose = require("mongoose");

const aiRegisterSchema = new mongoose.Schema({
    animalId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Animal",
        required: true
    },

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

    aiDate: {
        type: Date,
        required: true
    },

    aiCertificateNumber: {
        type: String,
        required: true,
        trim: true
    },

    numberPungawa: {
        type: String,
        trim: true
    },

    pastBirthDate: {
        type: Date
    },

    pastBirthHeiferType: {
        type: String,
        enum: ["Male", "Female"]
    }
}, { timestamps: true });

module.exports = mongoose.model("AIRegister", aiRegisterSchema);