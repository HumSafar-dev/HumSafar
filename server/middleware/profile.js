import User from "../models/User.js";
import { whyBlocked } from "../lib/verification.js";
import { activeSuspensionEnd, suspendedMessage } from "../lib/safetyRules.js";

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

// Also for those actions: someone suspended can still browse but not act, until the end date.
export function requireNotSuspended(req, res, next) {
    const end = activeSuspensionEnd(req.me);
    if (end) return res.status(403).json({ error: suspendedMessage(end), code: "suspended", suspendedUntil: end });
    next();
}
