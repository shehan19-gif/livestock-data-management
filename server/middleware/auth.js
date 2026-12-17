const jwt = require("jsonwebtoken");
const User = require("../models/User");

const INACTIVITY_LIMIT = 30 * 60 * 1000; // 30 minutes in ms

const auth = async (req, res, next) => {
    try {

        const accessToken = req.cookies.accessToken;
        const refreshToken = req.cookies.refreshToken;

        // No cookies at all
        if (!accessToken && !refreshToken) {
            return res.status(401).json({
                success: false,
                message: "Not authenticated. Please log in."
            });
        }

        // Try access token first
        if (accessToken) {
            try {
                
                const decoded = jwt.verify(accessToken, process.env.JWT_ACCESS_SECRET);

                // Check inactivity
                const user = await User.findById(decoded.id);

                if (!user) return res.status(401).json({ message: "User not found." });

                if (user.isActive === false) {
                    res.clearCookie("accessToken");
                    res.clearCookie("refreshToken");
                    return res.status(401).json({
                        success: false,
                        message: "This account has been deactivated."
                    });
                }

                const now = Date.now();
                const lastActive = new Date(user.lastActive).getTime();
                const inactive = now - lastActive;

                if(inactive > INACTIVITY_LIMIT) {
                    // Clear cookies and end session
                    res.clearCookie("accessToken");
                    res.clearCookie("refreshToken");
                    user.refreshToken = null;
                    user.lastActive = null;
                    await user.save();
                    return res.status(401).json({
                        success: false,
                        message: "Session expired due to inactivity. Please log in again."
                    });
                }

                // Update last active timestamp
                user.lastActive = new Date();
                await user.save();

                req.user = { id: user._id, role: user.role };
                return next();

            } catch (err) {
                
                // Access token expired
                if (err.name !== "TokenExpiredError") {
                    return res.status(401).json({
                        success: false,
                        message: "Invalid token. Please log in again."
                    });
                }

            }
        }

        // Access token expired - try refresh token
        if (!refreshToken) {
            return res.status(401).json({
                success: false,
                message: "Session ended. Please log in again."
            });
        }

        // Verify refresh token
        let decoded;

        try {

            decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

        } catch (err) {

            res.clearCookie("accessToken");
            res.clearCookie("refreshToken");
            return res.status(401).json({
                success: false,
                message: "Session expired. Please log in again."
            });

        }

        // Find user and match refresh token
        const user = await User.findById(decoded.id);

        if (!user || user.refreshToken !== refreshToken) {
            res.clearCookie("accessToken");
            res.clearCookie("refreshToken");
            return res.status(401).json({
                success: false,
                message: "Invalid session. Please log in again."
            });
        }

        if (user.isActive === false) {
            res.clearCookie("accessToken");
            res.clearCookie("refreshToken");
            return res.status(401).json({
                success: false,
                message: "This account has been deactivated."
            });
        }

        // Chek inactivity
        const now = Date.now();
        const lastActive = new Date(user.lastActive).getTime();
        const inactive = now - lastActive;

        if (inactive > INACTIVITY_LIMIT) {
            res.clearCookie("accessToken");
            res.clearCookie("refreshToken");
            user.refreshToken = null;
            user.lastActive = null;
            await user.save();
            return res.status(401).json({
                success: false,
                message: "Session expired due to inactivity. Please log in again"
            });
        }

        // Issue new access token
        const newAccessToken = jwt.sign(
            { id: user._id, role: user.role },
            process.env.JWT_ACCESS_SECRET,
            { expiresIn: "15m" }
        );

        // Update last active and set new access token cookie
        user.lastActive = new Date();
        await user.save();

        res.cookie("accessToken", newAccessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
            maxAge: 15 * 60 * 1000
        });

        req.user = { id: user._id, role: user.role };
        return next();

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Server error during authentication"
        });

    }
};

module.exports = auth;