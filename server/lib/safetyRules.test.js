import { test } from "node:test";
import assert from "node:assert/strict";
import {
    AUTO_SUSPEND_REPORTERS, AUTO_SUSPEND_WINDOW_DAYS, IMMEDIATE_REASONS, SUSPENSION_DAYS,
    activeSuspensionEnd, formatIST, isReportVisible, shouldAutoSuspend, suspendedMessage,
} from "./safetyRules.js";
import { requireNotSuspended } from "../middleware/profile.js";

const NOW = new Date("2026-12-15T10:45:00Z"); // 16:15 IST
const daysAgo = (n) => new Date(NOW.getTime() - n * 24 * 3600 * 1000);
const reportsFrom = (names, when = NOW) => names.map((reporter) => ({ reporter, createdAt: when }));

test("the numbers are the agreed ones", () => {
    assert.equal(AUTO_SUSPEND_REPORTERS, 5);
    assert.equal(AUTO_SUSPEND_WINDOW_DAYS, 30);
    assert.equal(SUSPENSION_DAYS, 7);
});

test("which reports admins see: harassment, unsafe and fake_profile at once; the rest after a second person reports", () => {
    for (const reason of IMMEDIATE_REASONS) assert.equal(isReportVisible(reason, 1), true, reason);
    assert.deepEqual([...IMMEDIATE_REASONS].sort(), ["fake_profile", "harassment", "unsafe"]);
    for (const reason of ["spam", "no_show", "other"]) {
        assert.equal(isReportVisible(reason, 1), false, `${reason} from one person is hidden`);
        assert.equal(isReportVisible(reason, 2), true, `${reason} from two people is shown`);
        assert.equal(isReportVisible(reason, 5), true);
    }
});

test("auto-suspend at 5 different reporters, not at 4", () => {
    assert.equal(shouldAutoSuspend(reportsFrom(["a", "b", "c", "d"]), NOW), false);
    assert.equal(shouldAutoSuspend(reportsFrom(["a", "b", "c", "d", "e"]), NOW), true);
    assert.equal(shouldAutoSuspend(reportsFrom(["a", "b", "c", "d", "e", "f"]), NOW), true);
});

test("5 reports from ONE person never suspend", () => {
    assert.equal(shouldAutoSuspend(reportsFrom(["a", "a", "a", "a", "a", "a"]), NOW), false);
    assert.equal(shouldAutoSuspend([...reportsFrom(["a", "a", "a", "a", "a"]), ...reportsFrom(["b", "c", "d"])], NOW), false);
});

test("reports older than 30 days don't count", () => {
    const old = reportsFrom(["a", "b", "c", "d"], daysAgo(31));
    assert.equal(shouldAutoSuspend([...old, ...reportsFrom(["e"])], NOW), false);
    const justInside = reportsFrom(["a", "b", "c", "d", "e"], daysAgo(29));
    assert.equal(shouldAutoSuspend(justInside, NOW), true);
});

test("reports from before the last suspension don't suspend again", () => {
    const first = reportsFrom(["a", "b", "c", "d", "e"], daysAgo(10));
    const suspendedAt = daysAgo(9);
    assert.equal(shouldAutoSuspend([...first, ...reportsFrom(["f"])], NOW, suspendedAt), false);
    // five NEW people after it does
    assert.equal(shouldAutoSuspend(reportsFrom(["f", "g", "h", "i", "j"]), NOW, suspendedAt), true);
});

test("a suspension ends by itself when its date passes", () => {
    const user = { suspendedUntil: new Date("2026-12-22T10:45:00Z") };
    assert.deepEqual(activeSuspensionEnd(user, NOW), user.suspendedUntil);
    assert.equal(activeSuspensionEnd(user, new Date("2026-12-22T10:45:00Z")), null); // exactly at the end: over
    assert.equal(activeSuspensionEnd(user, new Date("2026-12-23T00:00:00Z")), null);
    assert.equal(activeSuspensionEnd({}, NOW), null);
    assert.equal(activeSuspensionEnd(null, NOW), null);
});

test("the end date is shown in IST", () => {
    assert.equal(formatIST(new Date("2026-12-22T10:45:00Z")), "22 Dec 2026, 4:15 pm IST");
    assert.equal(formatIST(new Date("2026-12-22T18:35:00Z")), "23 Dec 2026, 12:05 am IST"); // next day in India
    const message = suspendedMessage(new Date("2026-12-22T10:45:00Z"));
    assert.match(message, /suspended until 22 Dec 2026, 4:15 pm IST/);
    assert.match(message, /contact the HumSafar team/);
    assert.ok(!/report/i.test(message), "never says who or what was reported");
});

function run(user, now) {
    const res = { statusCode: 200, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } };
    let passed = false;
    const realNow = Date.now;
    if (now) Date.now = () => now.getTime();
    try {
        requireNotSuspended({ me: user }, res, () => (passed = true));
    } finally {
        Date.now = realNow;
    }
    return { res, passed };
}

test("the gate: 403 with code 'suspended' and the end date; otherwise lets the request through", () => {
    const future = new Date(Date.now() + 3 * 24 * 3600 * 1000);
    const blocked = run({ suspendedUntil: future });
    assert.equal(blocked.passed, false);
    assert.equal(blocked.res.statusCode, 403);
    assert.equal(blocked.res.body.code, "suspended");
    assert.match(blocked.res.body.error, new RegExp(formatIST(future).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    assert.deepEqual(blocked.res.body.suspendedUntil, future);

    assert.equal(run({}).passed, true);
    assert.equal(run({ suspendedUntil: new Date(Date.now() - 1000) }).passed, true); // ended by itself
});
