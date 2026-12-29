// This code build connection with database to do operations with db.

const mongoose = require("mongoose");

const connectDB = async () => {
    if (!process.env.MONGO_URI) {
        console.error("MONGO_URI environment variable is not set");
        process.exit(1);
    }

    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("MongoDB Connected");
    } catch (err) {
        console.error("MongoDB is not connected:", err.message);
        process.exit(1);
    }
};

module.exports = connectDB;