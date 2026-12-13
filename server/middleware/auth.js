import { adminAuth } from "../firebaseAdmin.js";

export async function requireAuth(req, res, next) {
    if (process.env.ALLOW_DEV_AUTH === "true" && req.headers["x-dev-uid"]) {
        const uid = req.headers["x-dev-uid"];
        req.user = { uid, email: `${uid}@dev.local`, name: "Dev User" };
        return next();
    }
    
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;

    if (!token) {
        return res.status(401).json({ error: "Missing token" });
    }

    try {
        const decoded = await adminAuth.verifyIdToken(token);
        req.user = {
            uid: decoded.uid,
            email: decoded.email,
            name: decoded.name,
        };
        next();
    } catch (err) {
        res.status(401).json({ error: "Invalid or expired token" });
    }
}