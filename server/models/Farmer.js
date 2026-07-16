const mongoose = require("mongoose");

const farmerSchema = new mongoose.Schema({
    farmRegNumber: {
        type: String,
        required: true,
        unique: true
    },

    technicianNumber: {
        type: String,
        required: true
    },

    farmerName: {
        type: String,
        required: true
    },

    nicNumber: {
        type: String,
        required: true,
        unique: true
    },

    address: {
        type: String,
        required: true
    },

    telephoneNumber: {
        type: Number,
        required: true
    },

    district: {
        type: String,
        required: true
    },

    divisionalSecretariant: {
        type: String,
        required: true
    },

    veterinaryDivision: {
        type: String,
        required: true
    },

    gsDivision: {
        type: String,
        required: true
    }
});

module.exports = mongoose.model("Farmer", farmerSchema);