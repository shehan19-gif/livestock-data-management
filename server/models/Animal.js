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
        trim: true
    },

    birthDate: {
        type: Date
    },

    gender: {
        type: String,
        enum: ["male", "female"],
        required: true
    },

    category: {
        type: String,
        enum: ["milking", "heifer", "cub", "bull"],
        required: true
    },

    breed: {
        type: String,
        enum: ["hybrid", "local"]
    },

    breedDetail: {
        type: String,
        enum: ["european", "indian"]
    }

}, { timestamps: true });

animalSchema.index({ farmerId: 1, earMark: 1 }, { unique: true });

module.exports = mongoose.model("Animal", animalSchema);