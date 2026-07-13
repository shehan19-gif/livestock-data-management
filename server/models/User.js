const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({ 
    username: {
        type: String,
        required: true,
        unique: true
    },

    password: {
        type: String,
        required: true
    },

    role: {
        type: String,
        enum: ['Admin', 'Technician'],
        required: true
    },

    refreshToken: {
        type: String,
        default: null
    },

    lastActive: {
        type: Date,
        default: null
    }
 }, { timestamps: true });

 module.exports = mongoose.model("User", userSchema);