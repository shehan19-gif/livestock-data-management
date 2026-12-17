const bcrypt = require("bcryptjs");
const User = require("../models/User");

// Create user
const createUser = async (req, res) => {
    try {

        const { fullname, username, nic, password, role, email, contactNumber } = req.body;

        // Validate input
        if (!fullname || !username || !nic || !password || !role || !email) {
            return res.status(400).json({
                success: false,
                message: "FUllname, username, nic, password and role are required."
            });
        }

        // Validate role
        if (!["Admin", "Technician"].includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Role must be admin or technician."
            });
        }

        // Check duplicate username
        const existingUser = await User.findOne({ username });
        
        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Username already exists. Please choose a different one."
            });
        }

        // Check duplicate email
        const existingEmail = await User.findOne({ email });

        if (existingEmail) {
            return res.status(409).json({
                success: false,
                message: "Email already exists."
            });
        }

        // Validate password length
        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 6 characters."
            });
        }

        // Validate phone number
        if (contactNumber && !/^[0-9]{10}$/.test(contactNumber)) {
            return res.status(400).json({
                success: false,
                message: "Contact number must be 10 digits."
            });
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Create user
        const user = await User.create({
            fullname,
            username,
            nic,
            password: hashedPassword,
            role,
            email,
            contactNumber: contactNumber || null
        });

        return res.status(201).json({
            success: true,
            message: "User created successfully.",
            user: {
                id: user._id,
                fullname: user.fullname,
                username: user.username,
                nic: user.nic,
                role: user.role,
                email: user.email,
                contactNumber: user.contactNumber
            }
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while creating user."
        });

    }
};

// Get all users
const getAllUsers = async (req, res) => {
    try {

        const users = await User.find().select("-password -refreshToken");
        return res.status(200).json({
            success: true,
            data: users
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while fetching users."
        });

    }
};

// Get single user
const getUserById = async (req, res) => {
    try {

        const user = await User.findById(req.params.id).select("-password -refreshToken");
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }
        return res.status(200).json({
            success: true,
            data: user
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while fetching user."
        });

    }
};

// Update user
const updateUser = async (req, res) => {
    try {

        const { fullname, username, nic, password, role, email, contactNumber } = req.body;
        const updateFields = {};

        const user = await User.findById(req.params.id);
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        // Prevent admin from changing their own role
        if (req.user.id.toString() === req.params.id && role && role !== user.role) {
            return res.status(403).json({
                success: false,
                message: "You cannot change your own role."
            });
        }

        // Check duplicate username
        if (username && username !== user.username) {
            const existingUser = await User.findOne({
                username,
                _id: { $ne: req.params.id }
            });
            if (existingUser) {
                return res.status(409).json({
                    success: false,
                    message: "Username already exists."
                });
            }
            updateFields.username = username;
        }

        // Check contact number
        if (contactNumber !== undefined && (contactNumber || null) !== (user.contactNumber ?? null)) {
            if (contactNumber && !/^[0-9]{10}$/.test(contactNumber)) {
                return res.status(400).json({
                    success: false,
                    message: "Contact number must be 10 digits."
                });
            }
            updateFields.contactNumber = contactNumber || null;
        }

        // Update full name
        if (fullname) {
            updateFields.fullname = fullname;
        }

        // Update role
        if (role) {
            if (!["Admin", "Technician"].includes(role)) {
                return res.status(400).json({
                    success: false,
                    message: "Role must be admin or technician."
                });
            }
            updateFields.role = role;
        }

        // Update password
        if (password) {
            if (password.length < 6) {
                return res.status(400).json({
                    success: false,
                    message: "Password must be at least 6 characters."
                });
            }
            const salt = await bcrypt.genSalt(10);
            updateFields.password = await bcrypt.hash(password, salt);
        }

        // Update nic
        if (nic && nic !== user.nic) {
            const existing = await User.findOne({
                nic,
                _id: {$ne: req.params.id}
            });

            if (existing) {
                return res.status(409).json({
                    success: false,
                    message: "NIC already exists."
                });
            }

            updateFields.nic = nic;
        }

        // Update email
        if (email && email !== user.email) {
            const existing = await User.findOne({
                email,
                _id: { $ne: req.params.id }
            });

            if (existing) {
                return res.status(409).json({
                    success: false,
                    message: "Email already exists."
                });
            }
            updateFields.email = email;
        }

        const updatedUser = await User.findByIdAndUpdate(
            req.params.id,
            { $set: updateFields },
            { returnDocument: "after", runValidators: true }
        ).select("-password -refreshToken");

        return res.status(200).json({
            success: true,
            message: "User updated successfully.",
            data: updatedUser
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while updating user."
        });

    }
};

// Delete user
const deleteUser = async (req, res) => {
    try {

        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        // Prevent admin from deleting their own account
        if (req.user.id.toString() === req.params.id) {
            return res.status(403).json({
                success: false,
                message: "You cannot delete your own account."
            });
        }

        /* await user.deleteOne();

        return res.status(200).json({
            success: true,
            message: "User deleted successfully."
        }); */

        // Never deactivate the last active Admin
        if (user.role === "Admin") {
            const activeAdmins = await User.countDocuments({
                role: "Admin",
                isActive: { $ne: false }
            });
            if (activeAdmins <= 1) {
                return res.status(409).json({
                    success: false,
                    message: "The last active administrator cannot be deactivated."
                });
            }
        }

        user.isActive = false;
        user.deactivatedAt = new Date();
        user.refreshToken = null;
        user.lastActive = null;
        user.passwordResetRequested = false;
        await user.save();

        return res.status(200).json({
            success: true,
            message: "User deactivated successfully."
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while deleting user."
        });

    }
};

// Reactivate a deactivated user
const reactivateUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        user.isActive = true;
        user.deactivatedAt = null;
        await user.save();

        return res.status(200).json({
            success: true,
            message: "User reactivated successfully."
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while reactivating user."
        });
    }
};

module.exports = { createUser, getAllUsers, getUserById, updateUser, deleteUser, reactivateUser };