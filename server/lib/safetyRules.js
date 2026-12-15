// The rules for reports and suspensions, in one place. No database in here, so
// they are easy to test. The numbers are named constants: change them here only.

export const AUTO_SUSPEND_REPORTERS = 5; // this many DIFFERENT people reporting someone...
export const AUTO_SUSPEND_WINDOW_DAYS = 30; // ...within this many days suspends them automatically
export const SUSPENSION_DAYS = 7; // how long a suspension lasts

// These reports reach the admins at once. Any other reason (spam, no show, other)
// only shows up once the same person has been reported by this many different people.
export const IMMEDIATE_REASONS = ["harassment", "unsafe", "fake_profile"];
export const REPORTERS_TO_SHOW_OTHER_REASONS = 2;

const DAY_MS = 24 * 60 * 60 * 1000;

// Should admins see this report? `distinctReporters` counts the different people
// who have reported the same person (all reasons, all time).
export function isReportVisible(reason, distinctReporters) {
    return IMMEDIATE_REASONS.includes(reason) || distinctReporters >= REPORTERS_TO_SHOW_OTHER_REASONS;
}

// Auto-suspend when AUTO_SUSPEND_REPORTERS different people reported someone within
// the window. Reports from before their last suspension started don't count again,
// so one pile of reports causes one suspension, not one per new report.
// `reports` is a list of { reporter, createdAt }.
export function shouldAutoSuspend(reports, now = new Date(), lastSuspendedAt = null) {
    const windowStart = now.getTime() - AUTO_SUSPEND_WINDOW_DAYS * DAY_MS;
    const start = Math.max(windowStart, lastSuspendedAt ? new Date(lastSuspendedAt).getTime() : 0);
    const reporters = new Set(
        reports.filter((r) => new Date(r.createdAt).getTime() >= start).map((r) => String(r.reporter))
    );
    return reporters.size >= AUTO_SUSPEND_REPORTERS;
}

// When does this person's suspension end? null if they aren't suspended (or it already ended).
// Nothing "lifts" it: once the date has passed it simply stops counting.
export function activeSuspensionEnd(user, now = new Date()) {
    const end = user?.suspendedUntil ? new Date(user.suspendedUntil) : null;
    return end && end.getTime() > now.getTime() ? end : null;
}

// "22 Dec 2026, 4:41 pm IST"
export function formatIST(date) {
    const text = new Date(date).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true,
    });
    return `${text} IST`;
}

export function suspendedMessage(end) {
    return `Your account is suspended until ${formatIST(end)}. You can still sign in and browse, but you can't post, propose or join rides until then. If you think this is a mistake, please contact the HumSafar team.`;
}
