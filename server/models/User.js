const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    fullname: {
        type: String,
        required: true,
        trim: true
    },

    username: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },

    nic: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },

    contactNumber: {
        type: String,
        trim: true,
        default: null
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

    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true
    },

    passwordResetRequested: {
        type: Boolean,
        default: false
    },

    passwordResetRequestedAt: {
        type: Date,
        default: null
    },

    refreshToken: {
        type: String,
        default: null
    },

    lastActive: {
        type: Date,
        default: null
    },

    isActive: {
        type: Boolean,
        default: true
    },

    deactivatedAt: {
        type: Date,
        default: null
    }

 }, { timestamps: true });

 module.exports = mongoose.model("User", userSchema);