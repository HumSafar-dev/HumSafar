import AuditLog from "../models/AuditLog.js";
import User from "../models/User.js";

export const ACTION_TEXT = {
    verification_approved: "approved a student ID",
    verification_rejected: "rejected a student ID",
    user_suspended: "suspended",
    suspension_lifted: "lifted the suspension of",
    report_reviewed: "marked a report reviewed, about",
    report_reopened: "reopened a report about",
    college_approved: "approved the college",
    college_merged: "merged the college",
    college_rejected: "rejected the college",
};

// Writes one line to the audit trail. Never throws: a failed log must not undo the action itself.
export async function recordAudit({ adminUid, action, targetType, targetId, targetLabel = "", note = "" }) {
    try {
        await AuditLog.create({ adminUid, action, targetType, targetId: String(targetId), targetLabel, note: String(note).slice(0, 300) });
    } catch (err) {
        console.error("audit log failed:", err.message);
    }
}

// The latest entries with names filled in, for the admin page.
export async function recentAudit(limit = 100) {
    const entries = await AuditLog.find({}).sort({ createdAt: -1 }).limit(limit);
    const ids = [...new Set(entries.filter((e) => e.targetType === "user").map((e) => e.targetId))].filter((id) => /^[a-f\d]{24}$/i.test(id));
    const admins = [...new Set(entries.map((e) => e.adminUid))].filter((u) => u !== "auto");
    const [people, adminUsers] = await Promise.all([
        User.find({ _id: { $in: ids } }, "name"),
        User.find({ firebaseUid: { $in: admins } }, "name firebaseUid"),
    ]);
    const personName = new Map(people.map((u) => [String(u._id), u.name]));
    const adminName = new Map(adminUsers.map((u) => [u.firebaseUid, u.name]));
    return entries.map((e) => ({
        id: String(e._id),
        at: e.createdAt,
        who: e.adminUid === "auto" ? "automatically" : adminName.get(e.adminUid) || "an admin",
        action: e.action,
        text: ACTION_TEXT[e.action] || e.action,
        target: e.targetType === "user" ? personName.get(e.targetId) || "someone" : e.targetLabel,
        note: e.note,
    }));
}
