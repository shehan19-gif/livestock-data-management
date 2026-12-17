const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const sendEmail = require("../config/mailer");

// Tokens generate helper
const generateTokens = (userId, role) => {
    const accessToken = jwt.sign(
        { id: userId, role },
        process.env.JWT_ACCESS_SECRET,
        { expiresIn: "15m" }
    );

    const refreshToken = jwt.sign(
        { id: userId, role },
        process.env.JWT_REFRESH_SECRET,
        { expiresIn: "7d" }
    );

    return { accessToken, refreshToken };
};

// Set cookies helper
const setCookies = (res, accessToken, refreshToken) => {
    res.cookie("accessToken", accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
        maxAge: 15 * 60 * 1000
    });

    res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000
    });
};

const getMe = async (req, res) => {
    const user = await User.findById(req.user.id).select("username email role");

    try {

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "User not found."
            });
        }

        return res.status(200).json({
            success: true,
            user: {
                id: user._id,
                username: user.username,
                role: user.role
            }
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while fetching current user."
        });

    }
};

// Login function
const login = async (req, res) => {
    try {

        const { username, password } = req.body;

        // Validate input
        if (!username || !password) {
            return res.status(400).json({
                success: false,
                message: "Username and password are required."
            });
        }

        // Find user
        const user = await User.findOne({ username });
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid credentials."
            });
        }

        // Check password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid credentials."
            });
        }

        // Prevent deactivated accounts log in
        if (user.isActive === false) {
            return res.status(403).json({
                success: false,
                message: "This account has been deactivated. Please contact the administrator."
            });
        }

        // Generate tokens
        const { accessToken, refreshToken } = generateTokens(user._id, user.role);

        // Save refresh token and save last active
        // user.refreshToken = refreshToken;
        // user.lastActive = new Date();
        // await user.save();

        await User.findByIdAndUpdate(
            user._id,
            { $set: { lastActive: new Date(), refreshToken } },
            { timestamps: false }
        );

        // Set cookies
        setCookies(res, accessToken, refreshToken);

        return res.status(200).json({
            success: true,
            message: "Login successful.",
            user: { id: user._id, username: user.username, role: user.role }
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error during login."
        });

    }
};

// Logout function
const logout = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        
        if (user) {
            user.refreshToken = null;
            user.lastActive = null;
            await user.save();
        }

        res.clearCookie("accessToken");
        res.clearCookie("refreshToken");

        return res.status(200).json({
            success: true,
            message: "Logged out successfully."
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error during logout."
        });

    }
};

// Forgot password
const forgotPassword = async (req, res) => {
    try {

        const { username } = req.body;

        if (!username) {
            return res.status(400).json({ message: "Username is required." });
        }

        // Find the requesting officer
        const officer = await User.findOne({ username });

        if (!officer) {
            return res.status(404).json({
                success: false,
                message: "No account found with this username."
            });
        }

        if (officer.isActive === false) {
            return res.status(403).json({
                success: false,
                message: "This account has been deactivated. Please contact the administrator."
            });
        }

        // Find admin to notify
        const admin = await User.findOne({ role: "Admin" });

        if (!admin || !admin.email) {
            return res.status(500).json({
                success: false,
                message: "Admin not found. Please contact your system administrator."
            });
        }

        // Mark reset requested
        officer.passwordResetRequested = true,
        officer.passwordResetRequestedAt = new Date();

        await officer.save();

        // Send email to admin
        await sendEmail({
            // to: admin.email,
            to: "livestockdmshaliela@gmail.com",
            subject: "Password Reset Request - Livestock Data Management System",
            html: `
                <h3>Password Reset Request</h3>
                <p>The following user has requested a password reset:</p>
                <table border='1' cellpadding='1' cellspacing='0'>
                    <tr>
                        <td><strong>Username</strong></td>
                        <td>${officer.username}</td>
                    </tr>
                    <tr>
                        <td><strong>Email</strong></td>
                        <td>${officer.email}</td>
                    </tr>
                    <tr>
                        <td><strong>Role</strong></td>
                        <td>${officer.role}</td>
                    </tr>
                    <tr>
                        <td><strong>Requested At</strong></td>
                        <td>${new Date().toLocaleDateString()}</td>
                    </tr>
                </table>
                <p>Please log in to the system and reset their password.</p>
            `
        });

        return res.status(200).json({
            success: true,
            message: "Password reset request sent to Admin. Please wait for your new password via email."
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error during password reset request."
        });

    }
};

// Reset password by Admin
const resetPasswordByAdmin = async (req, res) => {
    try {

        const { userId, newPassword } = req.body;

        if (!userId || !newPassword) {
            return res.status(400).json({
                success: false,
                message: "User Id and New Password are required."
            });
        }

        if (newPassword.length < 5) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 6 characters."
            });
        }

        // Find officer
        const officer = await User.findById(userId);

        if (!officer) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        // Hash new password
        const salt = await bcrypt.genSalt(10);
        officer.password = await bcrypt.hash(newPassword, salt);

        // Clear reset request flag
        officer.passwordResetRequested = false;
        officer.passwordResetRequestedAt = null;

        // Clear any active session
        officer.refreshToken = null;
        officer.lastActive = null;

        await officer.save();

        // Send new password to officer via email
        await sendEmail({
            to: officer.email,
            subject: "Your Password Has Been Reset - Livestock Data Management System",
            html: `
                <h3>Password Reset Successful</h3>
                <p>Dear ${officer.username},</p>
                <p>Your password has been reset by the Administrator.</p>
                <table border="1" cellpadding="8" cellspacing="0">
                    <tr>
                        <td>
                            <strong>Username</strong>
                        </td>
                        <td>
                            ${officer.username}
                        </td>
                    </tr>
                    <tr>
                        <td>
                            <strong>New Password</strong>
                        </td>
                        <td>
                            ${newPassword}
                        </td>
                    </tr>
                </table>
                <p>Please log in and change your password immediately.</p>
                <p>If you did not request this reset, please contact your system administrator immediately.</p>
            `
        });

        return res.status(200).json({
            success: true,
            message: `Password reset successfully. New password has been sent to ${officer.email}`
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while resetting password."
        });

    }
};

// Change own password (Officer changes after receiving temp password)
const changePassword = async (req, res) => {
    try {

        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                message: "Current password and new password are required."
            });
        }

        if (newPassword.length < 5) {
            return res.status(400).json({
                success: false,
                message: "New password must be at least 6 characters."
            });
        }

        if (currentPassword === newPassword) {
            return res.status(400).json({
                success: false,
                message: "New password must be different from current password."
            });
        }

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        // Verify current password
        const isMatch = await bcrypt.compare(currentPassword, user.password);

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Current password is incorrect."
            });
        }

        // Hash and save new password
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(newPassword, salt);

        await user.save();

        // Send confirmation email to officer
        await sendEmail({
            to: user.email,
            subject: "Password Changed Successfully - Livestock Data Management System",
            html: `
                <h3>Password Changed</h3>
                <p>Dear ${user.username},</p>
                <p>Your password has been changed successfully.</p>
                <p>If you did not make this change, please contact your system administrator immediately.</p>
            `
        });

        return res.status(200).json({
            success: true,
            message: "Password changed successfully."
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while changing password."
        });

    }
};

// Get all pending reset requests
const getPendingResetRequests = async (req, res) => {
    try {

        const requests = await User.find({ passwordResetRequested: true })
        .select("username email role passwordResetRequestedAt")
        .sort({ passwordResetRequestedAt: -1 });

        return res.status(200).json({
            success: true,
            data: requests
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error while fetching reset requests."
        });

    }
};

module.exports = {
    getMe,
    login,
    logout,
    forgotPassword,
    resetPasswordByAdmin,
    changePassword,
    getPendingResetRequests
};