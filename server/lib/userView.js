import { collegeView } from "./collegeDb.js";

// A user's own profile, as the API returns it to them.
export function isAdminUser(user) {
    const admins = (process.env.ADMIN_EMAILS || "").toLowerCase().split(",").map((e) => e.trim()).filter(Boolean);
    return user.isAdmin || admins.includes(user.email);
}

export function userView(user) {
    return {
        id: String(user._id),
        name: user.name,
        email: user.email,
        gender: user.gender,
        // `collegeRef` must be populated. `collegeText` is the older free-text answer.
        college: user.collegeRef?.name ? collegeView(user.collegeRef) : null,
        collegeText: user.college,
        upiId: user.upiId,
        verificationStatus: user.verificationStatus,
        isAdmin: isAdminUser(user),
        ratingAvg: user.ratingCount ? +user.ratingAvg.toFixed(1) : null,
        ratingCount: user.ratingCount,
    };
}
