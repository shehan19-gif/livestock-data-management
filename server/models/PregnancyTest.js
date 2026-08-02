const mongoose = require("mongoose");

const pregnancyTestSchema = new mongoose.Schema({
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

    testDate: {
        type: Date,
        required: true
    },

    status: {
        type: String,
        enum: ["Pregnant", "NotPregnant"],
        required: true
    }
}, { timestamps: true });

module.exports = mongoose.model("PregnancyTest", pregnancyTestSchema);