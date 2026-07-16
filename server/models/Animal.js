const mongoose = require("mongoose");

const animalSchema = new mongoose.Schema({
    farmNumber: {
        type: String,
        required: true
    },

    earMark: {
        type: String,
        required: true,
        unique: true
    }
});

module.exports = mongoose.model("Animal", animalSchema);