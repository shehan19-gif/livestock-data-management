const mongoose = require("mongoose");
require("dotenv").config();

const connectDB = async () => {
    
    try {

        // Connect to the db using MongoDB URI
        await mongoose.connect(process.env.MONGO_URI, {
            dbName: "livestock"
        });

        console.log("MongoDB Connected");

    } catch(error) {

        console.error(error.message);
        process.exit(1);

    }

};

module.exports = connectDB;