// Import core modules
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
require("dotenv").config();

// Import DB connection
const dbConnection = require("./config/db");

// Import routes
const authRoutes = require("./routes/authRoutes");


// Import middleware
const auth = require("./middleware/auth");
const role = require("./middleware/role");


// Create the express app
const app = express();

// Imports and middleware implementation
dbConnection();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());
app.use(cookieParser());

app.use("/api/auth", authRoutes);

app.get("/", (req, res) => {
    res.status(200).json({ message: "Welcome to Livestock Data Management System" });
});

// Non-existing routes
app.all("/{*splat}", (req, res) => {
    res.status(404).json({ message: "404 - Page Not Found" });
});

// Initialize the server
app.listen(process.env.PORT, () => console.log(`Server running on port ${process.env.PORT}`));