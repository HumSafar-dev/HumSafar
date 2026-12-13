import { adminAuth } from "../firebaseAdmin.js";

// Works out who is calling from a Firebase ID token.
// ALLOW_DEV_AUTH is for local testing only: it trusts a made-up uid.
// Returns { uid, email, name, emailVerified } or throws.
export async function resolveUser({ token, devUid, devEmail }) {
    if (process.env.ALLOW_DEV_AUTH === "true" && devUid) {
        return { uid: devUid, email: devEmail || `${devUid}@dev.local`, name: "Dev User", emailVerified: !!devEmail };
    }
    if (!token) throw new Error("Missing token");
    const decoded = await adminAuth.verifyIdToken(token);
    return {
        uid: decoded.uid,
        email: decoded.email,
        name: decoded.name,
        emailVerified: !!decoded.email_verified,
    };
}

export async function requireAuth(req, res, next) {
    const header = req.headers.authorization || "";
    try {
        req.user = await resolveUser({
            token: header.startsWith("Bearer ") ? header.slice(7) : null,
            devUid: req.headers["x-dev-uid"],
            devEmail: req.headers["x-dev-email"],
        });
        next();
    } catch (err) {
        const missing = err.message === "Missing token";
        res.status(401).json({ error: missing ? "Missing token" : "Invalid or expired token" });
    }
}
