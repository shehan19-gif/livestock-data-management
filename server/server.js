// Import core modules
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
require("dotenv").config();

// Import DB connection
const dbConnection = require("./config/db");

// Import routes
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const farmerRoutes = require("./routes/farmerRoutes");
const animalRoutes = require("./routes/animalRoutes");
const aiRoutes = require("./routes/aiRoutes");
const issueRoutes = require("./routes/issueRoutes");
const statsRoutes = require("./routes/statsRoutes");
const reportRoutes = require("./routes/reportRoutes");


// Import middleware
const auth = require("./middleware/auth");
const role = require("./middleware/role");


// Create the express app
const app = express();

// Imports and middleware implementation
dbConnection();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({
    origin: ["http://localhost:5173", "https://livestock-data-management.netlify.app"],
    credentials: true
}));
app.use(cookieParser());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/farmers", farmerRoutes);
app.use("/api/animals", animalRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/issues", issueRoutes);
app.use("/api/stats", statsRoutes);
app.use("/api/reports", reportRoutes);
app.use('/api/search', require('./routes/searchRoutes'));

app.get("/", (req, res) => {
    res.status(200).json({ message: "Welcome to Livestock Data Management System" });
});

// Non-existing routes
app.all("/{*splat}", (req, res) => {
    res.status(404).json({ message: "404 - Page Not Found" });
});

// Initialize the server
app.listen(process.env.PORT, () => console.log(`Server running on port ${process.env.PORT}`));

module.exports = app;