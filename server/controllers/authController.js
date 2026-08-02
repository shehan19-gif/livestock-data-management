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
        sameSite: "strict",
        maxAge: 15 * 60 * 1000
    });

    res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000
    });
};

// Login function
const login = async (req, res) => {
    try {

        const { username, password } = req.body;

        // Validate input
        if (!username || !password) {
            return res.status(400).json({ message: "Username and password are required." });
        }

        // Find user
        const user = await User.findOne({ username });
        if (!user) {
            return res.status(401).json({ message: "Invalid credentials." });
        }

        // Check password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: "Invalid credentials." });
        }

        // Generate tokens
        const { accessToken, refreshToken } = generateTokens(user._id, user.role);

        // Save refresh token and save last active
        user.refreshToken = refreshToken;
        user.lastActive = new Date();
        await user.save();

        // Set cookies
        setCookies(res, accessToken, refreshToken);

        return res.status(200).json({
            message: "Login successful.",
            user: { id: user._id, username: user.username, role: user.role }
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({ message: "Server error during login." });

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

        return res.status(200).json({ message: "Logged out successfully." });

    } catch (err) {

        console.error(err);
        return res.status(500).json({ message: "Server error during logout." });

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
            return res.status(404).json({ message: "No account found with this username." });
        }

        // Find admin to notify
        const admin = await User.findOne({ role: "Admin" });

        if (!admin || !admin.email) {
            return res.status(500).json({ message: "Admin not found. Please contact your system administrator." });
        }

        // Mark reset requested
        officer.passwordResetRequested = true,
        officer.passwordResetRequestedAt = new Date();

        await officer.save();

        // Send email to admin
        await sendEmail({
            to: admin.email,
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

        return res.status(200).json({ message: "Password reset request sent to Admin. Please wait for your new password via email." });

    } catch (err) {

        console.error(err);
        return res.status(500).json({ message: "Server error during password reset request." });

    }
};

// Reset password by Admin
const resetPasswordByAdmin = async (req, res) => {
    try {

        const { userId, newPassword } = req.body;

        if (!userId || !newPassword) {
            return res.status(400).json({ message: "User Id and New Password are required." });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({ message: "Password must be at least 8 characters." });
        }

        // Find officer
        const officer = await User.find(userId);

        if (!officer) {
            return res.status(404).json({ message: "User not found." });
        }

        // Hash new password
        const salt = await bcrypt.genSalt(10);
        officer.password = await bcrypt.hash(newPassword, salt);

    } catch (err) {

        console.error(err);
        return res.status(500).json({ message: "Server error while resetting password." });

    }
};

module.exports = { login, logout };