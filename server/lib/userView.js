import { collegeView } from "./collegeDb.js";
import { isAdminEmail } from "../middleware/admin.js";
import { activeSuspensionEnd } from "./safetyRules.js";
import { CONSENT_VERSION } from "./consent.js";

// A user's own profile, as the API returns it to them.
// Only ADMIN_EMAILS decides (see middleware/admin.js).
export const isAdminUser = (user) => isAdminEmail(user.email);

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
        verificationNote: user.verificationStatus === "rejected" ? user.verificationNote : "",
        isAdmin: isAdminUser(user),
        consentAccepted: user.consentVersion === CONSENT_VERSION, // false: ask them to read and agree
        suspendedUntil: activeSuspensionEnd(user), // null unless suspended right now
        ratingAvg: user.ratingCount ? +user.ratingAvg.toFixed(1) : null,
        ratingCount: user.ratingCount,
    };
}
