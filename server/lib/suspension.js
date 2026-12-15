import Report from "../models/Report.js";
import RideGroup from "../models/RideGroup.js";
import RideRequest from "../models/RideRequest.js";
import { removeMember } from "./groupActions.js";
import { notify } from "./notify.js";
import { recordAudit } from "./audit.js";
import { AUTO_SUSPEND_REPORTERS, AUTO_SUSPEND_WINDOW_DAYS, SUSPENSION_DAYS, activeSuspensionEnd, shouldAutoSuspend, suspendedMessage } from "./safetyRules.js";

const DAY_MS = 24 * 60 * 60 * 1000;

// Suspends one person for SUSPENSION_DAYS. They are taken out of the groups they were in
// (the same way as leaving, so nobody waits for them) and their open requests are cancelled.
// `by` is the admin's sign-in uid, or "auto". The message never says who reported them.
export async function suspendUser(user, { by, reason, now = new Date() }) {
    const until = new Date(now.getTime() + SUSPENSION_DAYS * DAY_MS);
    user.suspendedUntil = until;
    user.suspendedAt = now;
    user.suspendedReason = reason;
    user.suspendedBy = by;
    await user.save();

    const groups = await RideGroup.find({ status: { $in: ["proposed", "confirmed"] }, "members.user": user._id });
    for (const group of groups) {
        await removeMember(group, user._id, { leaving: group.status === "confirmed" });
    }
    await RideRequest.updateMany({ user: user._id, status: "open" }, { status: "cancelled" });

    await notify(user._id, "suspended", suspendedMessage(until), "/my-rides");
    return until;
}

export async function liftSuspension(user) {
    user.suspendedUntil = undefined;
    user.suspendedReason = "";
    user.suspendedBy = "";
    await user.save();
    await notify(user._id, "suspension_lifted", "Your suspension has been lifted. You can post and join rides again.", "/find-ride");
}

// Called after every new report about `user`. Suspends them once enough different people
// have reported them recently. Someone already suspended is never suspended again or extended.
export async function maybeAutoSuspend(user, now = new Date()) {
    if (activeSuspensionEnd(user, now)) return null;
    const since = new Date(now.getTime() - AUTO_SUSPEND_WINDOW_DAYS * DAY_MS);
    const reports = await Report.find({ reported: user._id, createdAt: { $gte: since } }, "reporter createdAt");
    if (!shouldAutoSuspend(reports, now, user.suspendedAt)) return null;
    const until = await suspendUser(user, { by: "auto", reason: "Reported by several different riders", now });
    await recordAudit({ adminUid: "auto", action: "user_suspended", targetType: "user", targetId: user._id, note: `${AUTO_SUSPEND_REPORTERS} different reporters in ${AUTO_SUSPEND_WINDOW_DAYS} days` });
    return until;
}
