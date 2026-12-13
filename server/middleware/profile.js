import User from "../models/User.js";

// Loads the signed-in user's profile into req.me (needs requireAuth first).
export async function requireProfile(req, res, next) {
    try {
        const me = await User.findOne({ firebaseUid: req.user.uid });
        if (!me) return res.status(400).json({ error: "Create your profile first" });
        req.me = me;
        next();
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}

// For actions that put you in touch with other people.
export function requireVerified(req, res, next) {
    if (req.me.verificationStatus !== "verified") {
        return res.status(403).json({ error: "Verify your student status first" });
    }
    next();
}
