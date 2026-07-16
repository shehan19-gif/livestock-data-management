const mongoose = require("mongoose");

const farmSchema = new mongoose.Schema({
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
    },

    animals: {
        cows: {
            milking: {
                european: {
                    type: Number,
                    default: 0
                },

                indian: {
                    type: Number,
                    default: 0
                },

                local: {
                    type: Number,
                    default: 0
                }
            },
            heifer: {
                european: {
                    type: Number,
                    default: 0
                },

                indian: {
                    type: Number,
                    default: 0
                },

                local: {
                    type: Number,
                    default: 0
                }
            },
            calf: {
                european: {
                    type: Number,
                    default: 0
                },

                indian: {
                    type: Number,
                    default: 0
                },

                local: {
                    type: Number,
                    default: 0
                }
            },
            male: {
                european: {
                    type: Number,
                    default: 0
                },

                indian: {
                    type: Number,
                    default: 0
                },

                local: {
                    type: Number,
                    default: 0
                }
            }
        }
    }
}, { timestamps: true });

module.exports = mongoose.model("Farm", farmSchema);