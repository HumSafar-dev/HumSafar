import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import { connectDB } from "./db.js";
import userRoutes from "./routes/users.js";
import { requireAuth } from "./middleware/auth.js";
import rideRoutes from "./routes/rides.js";
import matchRoutes from "./routes/matches.js";
import groupRoutes from "./routes/groups.js";
import safetyRoutes from "./routes/safety.js";
import verificationRoutes from "./routes/verification.js";
import collegeRoutes from "./routes/colleges.js";
import adminRoutes from "./routes/admin.js";
import usualRoutes from "./routes/usual.js";
import statsRoutes from "./routes/stats.js";
import notificationRoutes from "./routes/notifications.js";
import { startMaintenance } from "./jobs/maintenance.js";
import { createServer } from "http";
import { attachSocket } from "./socket.js";
import { allowedOrigins } from "./lib/config.js";
import { errorHandler, guardProcess, mountBodyParsers, notFoundApi, requestLogger, securityHeaders } from "./lib/http.js";
import { rateLimit } from "./lib/rateLimit.js";

// Dev auth trusts any made-up user id. It must never run in production.
if (process.env.ALLOW_DEV_AUTH === "true" && process.env.NODE_ENV === "production") {
    console.error("ALLOW_DEV_AUTH=true is not allowed when NODE_ENV=production. Refusing to start.");
    process.exit(1);
}

guardProcess(); // a stray error is logged, not fatal

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1); // behind Render's proxy, so req.ip is the visitor's address
const PORT = process.env.PORT || 4000;
// The web app's address(es), from CLIENT_ORIGIN. Browsers on other addresses are refused.
const ORIGINS = allowedOrigins();

app.use((req, res, next) => {
    res.set("Vary", "Origin");
    if (ORIGINS.includes(req.headers.origin)) res.set("Access-Control-Allow-Origin", req.headers.origin);
    res.set({
        "Access-Control-Allow-Headers": "Authorization, Content-Type, X-Dev-Uid, X-Dev-Email",
        "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
    });
    if (req.method === "OPTIONS") return res.sendStatus(204);
    next();
});
app.use(securityHeaders());
app.use(requestLogger());
mountBodyParsers(app); // 100 KB for everything, 3 MB only for ID photos
// A blunt guard per address; the sensitive routes have tighter limits of their own.
app.use("/api", rateLimit({ max: 600, windowMs: 60 * 1000 }));
app.use("/api/stats", statsRoutes); // public: no sign-in needed
app.use("/api/rides", requireAuth, rideRoutes);
app.use("/api/users", requireAuth, userRoutes);
app.use("/api/matches", requireAuth, matchRoutes);
app.use("/api/groups", requireAuth, groupRoutes);
app.use("/api/safety", requireAuth, safetyRoutes);
app.use("/api/verification", requireAuth, verificationRoutes);
app.use("/api/colleges", requireAuth, collegeRoutes);
app.use("/api/admin", requireAuth, adminRoutes);
app.use("/api/usual", requireAuth, usualRoutes);
app.use("/api/notifications", requireAuth, notificationRoutes);

// Render pings /health to see the service is up. /api/health is the same thing.
app.get(["/health", "/api/health"], (req, res) => {
    res.json({
        status: "ok",
        app: "humsafar-api",
        db: mongoose.connection.readyState === 1 ? "connected" : "not connected",
    });
});

// Unknown API paths get JSON, and any error thrown in a route becomes a clean JSON 500.
app.use("/api", notFoundApi);
app.use(errorHandler());

async function start() {
    await connectDB(process.env.MONGODB_URI);
    const httpServer = createServer(app);
    attachSocket(httpServer, ORIGINS);
    httpServer.listen(PORT, () => {
        console.log(`API listening on port ${PORT}`);
        startMaintenance();
    });
}

start();