// End-to-end test of reports against a throwaway database (hs_scratch_*, dropped at the end).
// It talks to MongoDB, so it only runs when you ask:   npm run test:db
import "dotenv/config";
import { test, after } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import mongoose from "mongoose";
import express from "express";

const enabled = process.env.RUN_DB_TESTS === "1";
const opts = { skip: enabled ? false : "set RUN_DB_TESTS=1 (npm run test:db) to run" };

let server, base;
const models = {};
const ADMIN = { uid: "admin1", email: "boss@x.test" };

async function setup() {
    process.env.ALLOW_DEV_AUTH = "true";
    process.env.NODE_ENV = "test";
    process.env.ADMIN_EMAILS = ADMIN.email;
    const dbName = `hs_scratch_reports_${crypto.randomBytes(4).toString("hex")}`;
    await mongoose.connect(process.env.MONGODB_URI, { dbName });
    const { requireAuth } = await import("../middleware/auth.js");
    models.User = (await import("../models/User.js")).default;
    models.Report = (await import("../models/Report.js")).default;
    models.RideGroup = (await import("../models/RideGroup.js")).default;
    models.RideRequest = (await import("../models/RideRequest.js")).default;
    models.Notification = (await import("../models/Notification.js")).default;
    const app = express();
    app.use(express.json());
    app.use("/api/safety", requireAuth, (await import("./safety.js")).default);
    app.use("/api/admin", requireAuth, (await import("./admin.js")).default);
    await new Promise((ok) => (server = app.listen(0, ok)));
    base = `http://localhost:${server.address().port}`;
}

after(async () => {
    server?.close();
    if (mongoose.connection.readyState === 1 && mongoose.connection.name.startsWith("hs_scratch_")) {
        await mongoose.connection.dropDatabase();
    }
    await mongoose.disconnect();
});

const call = async (who, method, path, body) => {
    const res = await fetch(base + path, {
        method,
        headers: { "Content-Type": "application/json", ...(who && { "x-dev-uid": who.uid, "x-dev-email": who.email }) },
        body: body && JSON.stringify(body),
    });
    return { status: res.status, body: await res.json().catch(() => null) };
};

test("reports: duplicate check, group check, admin alerts, admin list and review, non-admin 403", opts, async () => {
    await setup();
    const { User, Report, RideGroup, RideRequest, Notification } = models;
    const mk = (uid, name, email) => User.create({ firebaseUid: uid, name, email, gender: "female", verificationStatus: "verified" });
    const [asha, ravi, mira, boss] = await Promise.all([
        mk("u1", "Asha", "asha@x.test"), mk("u2", "Ravi", "ravi@x.test"), mk("u3", "Mira", "mira@x.test"), mk(ADMIN.uid, "Boss", ADMIN.email),
    ]);
    const A = { uid: "u1", email: "asha@x.test" }, R = { uid: "u2", email: "ravi@x.test" };
    const pt = { label: "x", location: { type: "Point", coordinates: [72.5, 23] } };
    const rq = (u) => RideRequest.create({ user: u._id, role: "joining", mode: "cab", src: pt, dst: pt, date: "2026-12-15", earliest: "16:00", latest: "17:00" });
    const [qa, qr, qm] = [await rq(asha), await rq(ravi), await rq(mira)];
    const mem = (u, q) => ({ user: u._id, request: q._id, status: "accepted" });
    const withRavi = await RideGroup.create({ driverRequest: qr._id, proposedBy: ravi._id, status: "confirmed", members: [mem(asha, qa), mem(ravi, qr)] });
    const withoutRavi = await RideGroup.create({ driverRequest: qm._id, proposedBy: mira._id, status: "confirmed", members: [mem(asha, qa), mem(mira, qm)] });

    // the group must include both people
    let r = await call(A, "POST", "/api/safety/report", { userId: String(ravi._id), reason: "unsafe", groupId: String(withoutRavi._id) });
    assert.equal(r.status, 400);
    r = await call(A, "POST", "/api/safety/report", { userId: String(ravi._id), reason: "unsafe", groupId: "nonsense" });
    assert.equal(r.status, 400);
    assert.equal(await Report.countDocuments(), 0);

    // a good report is saved and every admin hears about it
    r = await call(A, "POST", "/api/safety/report", { userId: String(ravi._id), reason: "unsafe", details: "drove too fast", groupId: String(withRavi._id) });
    assert.equal(r.status, 201);
    const saved = await Report.findById(r.body.id);
    assert.equal(saved.status, "open");
    const alerts = await Notification.find({ type: "report" });
    assert.equal(alerts.length, 1);
    assert.equal(String(alerts[0].user), String(boss._id));
    assert.match(alerts[0].text, /Asha reported Ravi \(Unsafe behaviour\)/);
    assert.ok(!alerts[0].text.includes("drove too fast"));
    assert.equal(alerts[0].link, "/admin#reports");

    // the same person again while it is still open: 409 with a friendly message, nothing saved or sent
    r = await call(A, "POST", "/api/safety/report", { userId: String(ravi._id), reason: "spam" });
    assert.equal(r.status, 409);
    assert.match(r.body.error, /already reported/);
    assert.equal(await Report.countDocuments(), 1);
    assert.equal(await Notification.countDocuments({ type: "report" }), 1);

    // a different person is fine
    assert.equal((await call(A, "POST", "/api/safety/report", { userId: String(mira._id), reason: "no_show" })).status, 201);

    // non-admins and signed-out callers are kept out of every admin report route
    for (const who of [A, R, null]) {
        const want = who ? 403 : 401;
        assert.equal((await call(who, "GET", "/api/admin/reports")).status, want);
        assert.equal((await call(who, "GET", "/api/admin/reports/summary")).status, want);
        assert.equal((await call(who, "PATCH", `/api/admin/reports/${saved._id}`, { status: "reviewed" })).status, want);
    }
    assert.equal((await Report.findById(saved._id)).status, "open"); // the 403 PATCH changed nothing

    // admin list: open first, names, counts, ride info
    r = await call(ADMIN, "GET", "/api/admin/reports");
    assert.equal(r.status, 200);
    assert.equal(r.body.length, 2);
    assert.ok(r.body.every((x) => x.status === "open"));
    const onRavi = r.body.find((x) => x.reported.name === "Ravi");
    assert.equal(onRavi.reporter.name, "Asha");
    assert.equal(onRavi.reason, "unsafe");
    assert.equal(onRavi.details, "drove too fast");
    assert.equal(onRavi.groupId, String(withRavi._id));
    assert.equal(onRavi.reported.totalReports, 1);
    assert.equal(onRavi.ride.date, "2026-12-15");
    assert.equal((await call(ADMIN, "GET", "/api/admin/reports/summary")).body.open, 2);

    // review: bad input, then mark reviewed
    assert.equal((await call(ADMIN, "PATCH", `/api/admin/reports/${saved._id}`, { status: "deleted" })).status, 400);
    assert.equal((await call(ADMIN, "PATCH", "/api/admin/reports/nonsense", { status: "reviewed" })).status, 404);
    r = await call(ADMIN, "PATCH", `/api/admin/reports/${saved._id}`, { status: "reviewed" });
    assert.equal(r.body.status, "reviewed");
    const after1 = await Report.findById(saved._id);
    assert.equal(after1.reviewedBy, ADMIN.uid);
    assert.ok(after1.reviewedAt);
    assert.equal((await call(ADMIN, "GET", "/api/admin/reports/summary")).body.open, 1);

    // reviewed ones sort after open ones
    r = await call(ADMIN, "GET", "/api/admin/reports");
    assert.deepEqual(r.body.map((x) => x.status), ["open", "reviewed"]);

    // once reviewed, the same person can be reported again; the total for that person goes up
    assert.equal((await call(A, "POST", "/api/safety/report", { userId: String(ravi._id), reason: "harassment" })).status, 201);
    r = await call(ADMIN, "GET", "/api/admin/reports");
    assert.ok(r.body.filter((x) => x.reported.name === "Ravi").every((x) => x.reported.totalReports === 2));

    // reopen clears the review marks
    r = await call(ADMIN, "PATCH", `/api/admin/reports/${saved._id}`, { status: "open" });
    assert.equal(r.body.status, "open");
    const reopened = await Report.findById(saved._id);
    assert.equal(reopened.reviewedAt, undefined);
    assert.equal(reopened.reviewedBy, "");

    // with no admins configured the report still goes through, nobody is notified
    process.env.ADMIN_EMAILS = "";
    await Notification.deleteMany({});
    await Report.deleteMany({});
    assert.equal((await call(A, "POST", "/api/safety/report", { userId: String(ravi._id), reason: "spam" })).status, 201);
    assert.equal(await Notification.countDocuments({ type: "report" }), 0);
});
