import User from "../models/User.js";
import { adminEmails } from "../middleware/admin.js";

export const REASON_LABELS = {
    harassment: "Harassment",
    unsafe: "Unsafe behaviour",
    no_show: "Didn't show up",
    spam: "Spam",
    fake_profile: "Fake profile",
    other: "Something else",
};

export const DUPLICATE_REPORT_MESSAGE =
    "You've already reported this person and we haven't looked at it yet. No need to send it again.";

// The ids of everyone who is an admin (the emails in ADMIN_EMAILS that have a profile).
export async function adminUserIds(env = process.env) {
    const emails = adminEmails(env);
    if (!emails.length) return [];
    return (await User.find({ email: { $in: emails } }, "_id")).map((u) => u._id);
}

export function adminAlertText(reporterName, reportedName, reason) {
    return `New safety report: ${reporterName} reported ${reportedName} (${REASON_LABELS[reason] || reason}).`;
}

// One report as the admin page sees it. `total` is how many reports that person has received.
export function reportView(report, { total, ride }) {
    return {
        id: String(report._id),
        status: report.status,
        reason: report.reason,
        reasonLabel: REASON_LABELS[report.reason] || report.reason,
        details: report.details || "",
        createdAt: report.createdAt,
        reviewedAt: report.reviewedAt || null,
        groupId: report.group ? String(report.group) : null,
        ride: ride || null,
        reporter: { id: String(report.reporter._id), name: report.reporter.name, email: report.reporter.email },
        reported: { id: String(report.reported._id), name: report.reported.name, email: report.reported.email, totalReports: total },
    };
}
