import mongoose from "mongoose";

export async function connectDB(uri) {
    if (!uri) {
        throw new Error("MONGODB_URI is missing. Check server/.env");
    }

    try {
        // MONGODB_DB lets tests use a throwaway database on the same cluster
        await mongoose.connect(uri, process.env.MONGODB_DB ? { dbName: process.env.MONGODB_DB } : {});
        console.log("MongoDB connected:", mongoose.connection.name);
    } catch (error) {
        console.error("MongoDB connection failed:", error.message);
        process.exit(1);
    }
}