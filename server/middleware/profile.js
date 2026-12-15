import User from "../models/User.js";
import { whyBlocked } from "../lib/verification.js";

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

// For actions that put you in touch with other people: posting a request,
// proposing or joining a group. Browsing stays open to everyone.
export function requireVerified(req, res, next) {
    const why = whyBlocked(req.me);
    if (why) return res.status(403).json({ error: why, code: "not_verified", verificationStatus: req.me.verificationStatus });
    next();
}
