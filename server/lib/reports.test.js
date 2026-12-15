import { test } from "node:test";
import assert from "node:assert/strict";
import Report from "../models/Report.js";
import adminRouter from "../routes/admin.js";
import safetyRouter from "../routes/safety.js";
import { adminOnly } from "../middleware/admin.js";
import { REASON_LABELS, adminAlertText, reportView } from "./reports.js";

test("every reason a rider can pick has a label, and the model accepts the same list", () => {
    const modelReasons = Report.schema.path("reason").enumValues;
    assert.deepEqual(Object.keys(REASON_LABELS).sort(), [...modelReasons].sort());
});

test("a new report starts open", () => {
    assert.equal(Report.schema.path("status").defaultValue, "open");
    assert.deepEqual(Report.schema.path("status").enumValues, ["open", "reviewed"]);
    const r = new Report({ reporter: "6561f0a5c5d4f1a1b2c3d4e5", reported: "6561f0a5c5d4f1a1b2c3d4e6", reason: "spam" });
    assert.equal(r.status, "open");
    assert.equal(r.reviewedAt, undefined);
});

test("the admin alert names both people and the reason, but not the details", () => {
    const text = adminAlertText("Asha", "Ravi", "unsafe");
    assert.equal(text, "New safety report: Asha reported Ravi (Unsafe behaviour).");
});

test("reportView carries what the admin page needs", () => {
    const v = reportView(
        {
            _id: "a1", status: "open", reason: "no_show", details: "waited 20 min", createdAt: new Date("2026-12-15T10:00:00Z"),
            group: "g1", reporter: { _id: "u1", name: "Asha", email: "a@x.test" }, reported: { _id: "u2", name: "Ravi", email: "r@x.test" },
        },
        { total: 3, ride: { status: "confirmed", date: "2026-12-15", earliest: "16:00", latest: "17:00" } }
    );
    assert.equal(v.reasonLabel, "Didn't show up");
    assert.equal(v.reported.totalReports, 3);
    assert.equal(v.reporter.name, "Asha");
    assert.equal(v.groupId, "g1");
    assert.equal(v.ride.date, "2026-12-15");
});

function routesOf(router) {
    return router.stack.filter((l) => l.route).map((l) => `${Object.keys(l.route.methods)[0].toUpperCase()} ${l.route.path}`);
}

test("the admin report routes exist, and the safety report route is not an admin route", () => {
    const admin = routesOf(adminRouter);
    for (const r of ["GET /reports", "GET /reports/summary", "PATCH /reports/:id"]) assert.ok(admin.includes(r), r);
    assert.ok(routesOf(safetyRouter).includes("POST /report"));
});

test("the summary route is registered before anything with an :id that could swallow it", () => {
    const admin = routesOf(adminRouter);
    assert.ok(admin.indexOf("GET /reports/summary") < admin.indexOf("PATCH /reports/:id"));
});

test("people who are not admins get 403 from the gate on those routes", () => {
    const res = { statusCode: 0, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } };
    let called = false;
    adminOnly({ user: { emailVerified: true }, me: { email: "rider@x.test" } }, res, () => (called = true));
    assert.equal(res.statusCode, 403);
    assert.equal(called, false);
});
