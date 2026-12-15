import { requireProfile } from "./profile.js";

// The admins are exactly the emails listed in ADMIN_EMAILS (comma separated).
// An empty or missing list means nobody is an admin.
export function adminEmails(env = process.env) {
    return (env.ADMIN_EMAILS || "").toLowerCase().split(",").map((e) => e.trim()).filter(Boolean);
}

export function isAdminEmail(email, env = process.env) {
    return !!email && adminEmails(env).includes(String(email).toLowerCase());
}

// Needs requireAuth (req.user) and requireProfile (req.me) to have run first.
// The sign-in provider must have verified the email, so nobody can claim an
// admin address by signing up with it unverified.
export function adminOnly(req, res, next) {
    if (!req.user?.emailVerified || !isAdminEmail(req.me?.email)) {
        return res.status(403).json({ error: "Admins only" });
    }
    next();
}

// Put this first on every admin route.
export const requireAdmin = [requireProfile, adminOnly];
