// Small pieces of HTTP plumbing for server.js, written out here so they can be tested.

import express from "express";

// JSON bodies: small everywhere, except ID photos (base64) which get their own bigger limit.
// The photo parser must come first, or the small one would reject the photo.
export function mountBodyParsers(app) {
    app.use("/api/verification", express.json({ limit: "3mb" }));
    app.use(express.json({ limit: "100kb" }));
}

// Safe defaults for an API that only returns JSON (and photos).
export function securityHeaders(env = process.env) {
    return (req, res, next) => {
        res.set({
            "X-Content-Type-Options": "nosniff",
            "Referrer-Policy": "no-referrer",
            "X-Frame-Options": "DENY",
        });
        if (env.NODE_ENV === "production") res.set("Strict-Transport-Security", "max-age=15552000");
        next();
    };
}

// One line per request: method, path (no query string), status, milliseconds.
// Never logs bodies, tokens or emails. The health check is skipped (Render calls it constantly).
export function requestLogger(log = console.log, clock = () => Date.now()) {
    return (req, res, next) => {
        const path = (req.originalUrl || req.url || "").split("?")[0];
        if (path === "/health" || path === "/api/health") return next();
        const start = clock();
        res.on("finish", () => log(`${req.method} ${path} ${res.statusCode} ${clock() - start}ms`));
        next();
    };
}

export function notFoundApi(req, res) {
    res.status(404).json({ error: "Not found" });
}

// Anything thrown inside a route ends up here: a clean JSON answer, never a crash or an HTML page.
export function errorHandler(log = console.error) {
    // eslint-disable-next-line no-unused-vars
    return (err, req, res, next) => {
        if (res.headersSent) return next(err);
        if (err?.type === "entity.too.large") return res.status(413).json({ error: "That request is too big." });
        if (err?.type === "entity.parse.failed") return res.status(400).json({ error: "That request wasn't valid JSON." });
        log("request failed:", req.method, (req.originalUrl || "").split("?")[0], err?.message);
        res.status(500).json({ error: "Something went wrong on our side. Please try again." });
    };
}

// A stray error in a timer or a socket callback is logged instead of stopping the server.
export function guardProcess(proc = process, log = console.error) {
    proc.on("unhandledRejection", (reason) => log("unhandled rejection:", reason?.message || reason));
    proc.on("uncaughtException", (err) => log("uncaught exception:", err?.message || err));
}
