const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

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

module.exports = { login, logout };