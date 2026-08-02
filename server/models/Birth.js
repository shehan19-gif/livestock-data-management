const mongoose = require("mongoose");

const birthSchema = new mongoose.Schema({
    aiRegisteredId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "AIRegister",
        required: true,
        unique: true
    },

    animalId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Animal",
        required: true
    },

    birthDate: {
        type: Date,
        required: true
    },

    heiferType: {
        type: String,
        enum: ["Male", "Female"],
        required: true
    }
}, { timestamps: true });

module.exports = mongoose.model("Birth", birthSchema);