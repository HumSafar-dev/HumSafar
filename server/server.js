import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import { connectDB } from "./db.js";
import userRoutes from "./routes/users.js";
import { requireAuth } from "./middleware/auth.js";
import rideRoutes from "./routes/rides.js";
import matchRoutes from "./routes/matches.js";
import groupRoutes from "./routes/groups.js";

const app = express();
const PORT = process.env.PORT || 4000;

app.use(express.json());
app.use("/api/rides", requireAuth, rideRoutes);
app.use("/api/users", requireAuth, userRoutes);
app.use("/api/matches", requireAuth, matchRoutes);
app.use("/api/groups", requireAuth, groupRoutes);

app.get("/api/health", (req, res) => {
    res.json({
        status: "ok",
        app: "humsafar-api",
        db: mongoose.connection.readyState === 1 ? "connected" : "not connected",
    });
});

async function start() {
    await connectDB(process.env.MONGODB_URI);
    app.listen(PORT, () => {
        console.log(`API running on http://localhost:${PORT}`);
    });
}

start();