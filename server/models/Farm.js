const mongoose = require("mongoose");

const farmSchema = new mongoose.Schema({
    technicianId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    
    farmRegNumber: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },

    farmerName: {
        type: String,
        required: true,
        trim: true
    },

    nicNumber: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },

    address: {
        type: String,
        required: true,
        trim: true
    },

    telephoneNumber: {
        type: String,
        required: true,
        trim: true
    },

    district: {
        type: String,
        required: true,
        trim: true
    },

    divisionalSecretariat: {
        type: String,
        required: true,
        trim: true
    },

    veterinaryDivision: {
        type: String,
        required: true,
        trim: true
    },

    gsDivision: {
        type: String,
        required: true,
        trim: true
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
            heifers: {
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