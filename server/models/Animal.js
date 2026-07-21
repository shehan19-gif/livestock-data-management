const mongoose = require("mongoose");

const animalSchema = new mongoose.Schema({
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

    earMark: {
        type: String,
        required: true,
        trim: true
    },

    name: {
        type: String,
        required: true,
        trim: true
    },

    birthDate: {
        type: Date
    },

    gender: {
        type: String,
        enum: ["Male", "Female"],
        required: true
    },

    category: {
        type: String,
        enum: ["Milking", "Heifer", "Cub", "Bull"],
        required: true
    },

    breed: {
        type: String,
        enum: ["Hybrid", "Local"]
    },

    breedDetail: {
        type: String,
        enum: ["European", "Indian"]
    }

}, { timestamps: true });

animalSchema.index({ farmerId: 1, earMark: 1 }, { unique: true });

module.exports = mongoose.model("Animal", animalSchema);