import User from "../models/User.js";
import Report from "../models/Report.js";
import { IMMEDIATE_REASONS, REPORTERS_TO_SHOW_OTHER_REASONS } from "./safetyRules.js";
import { adminEmails } from "../middleware/admin.js";
import { activeSuspensionEnd } from "./safetyRules.js";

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

// A report with no status stored (made before the field existed) counts as open.
export const OPEN = { status: { $ne: "reviewed" } };

// How many DIFFERENT people have reported this person (any reason, any time).
export async function distinctReporterCount(reportedId) {
    return (await Report.distinct("reporter", { reported: reportedId })).length;
}

// Which reports may admins see? Harassment, unsafe and fake_profile always. The others only
// for people who have been reported by 2 or more different people. Hidden reports stay saved
// and show up as soon as the second person reports.
export async function visibleReportsFilter() {
    const repeat = await Report.aggregate([
        { $group: { _id: "$reported", reporters: { $addToSet: "$reporter" } } },
        { $match: { [`reporters.${REPORTERS_TO_SHOW_OTHER_REASONS - 1}`]: { $exists: true } } },
        { $project: { _id: 1 } },
    ]);
    return { $or: [{ reason: { $in: IMMEDIATE_REASONS } }, { reported: { $in: repeat.map((r) => r._id) } }] };
}

// The ids of everyone who is an admin (the emails in ADMIN_EMAILS that have a profile).
export async function adminUserIds(env = process.env) {
    const emails = adminEmails(env);
    if (!emails.length) return [];
    return (await User.find({ email: { $in: emails } }, "_id")).map((u) => u._id);
}

export function adminAlertText(reporterName, reportedName, reason, reporters = 1) {
    const more = reporters >= 2 ? ` ${reporters} people have now reported ${reportedName}.` : "";
    return `New safety report: ${reporterName} reported ${reportedName} (${REASON_LABELS[reason] || reason}).${more}`;
}

export const REPORTER_THANKS = "We looked at your report. Thank you for telling us.";

// One report as the admin page sees it. `total` is how many reports that person has received.
export function reportView(report, { total, reporters = 1, ride }) {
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
        reported: {
            id: String(report.reported._id), name: report.reported.name, email: report.reported.email,
            totalReports: total, distinctReporters: reporters,
            suspendedUntil: activeSuspensionEnd(report.reported), // null unless suspended right now
        },
    };
}
