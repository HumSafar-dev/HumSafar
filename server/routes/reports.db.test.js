// End-to-end tests of reports and suspensions against a throwaway database (hs_scratch_*, dropped at the end).
// They talk to MongoDB, so they only run when you ask:   npm run test:db
import "dotenv/config";
import { test, after } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import mongoose from "mongoose";
import express from "express";

const enabled = process.env.RUN_DB_TESTS === "1";
const opts = { skip: enabled ? false : "set RUN_DB_TESTS=1 (npm run test:db) to run" };
const DAY = 24 * 3600 * 1000;

let server, base, ready;
const M = {}; // models and helpers, loaded after the environment is set
const ADMIN = { uid: "admin1", email: "boss@x.test" };
let counter = 0;

function setup() {
    ready ??= (async () => {
        process.env.ALLOW_DEV_AUTH = "true";
        process.env.NODE_ENV = "test";
        process.env.ADMIN_EMAILS = ADMIN.email;
        const dbName = `hs_scratch_reports_${crypto.randomBytes(4).toString("hex")}`;
        await mongoose.connect(process.env.MONGODB_URI, { dbName });
        const { requireAuth } = await import("../middleware/auth.js");
        M.User = (await import("../models/User.js")).default;
        M.Report = (await import("../models/Report.js")).default;
        M.RideGroup = (await import("../models/RideGroup.js")).default;
        M.RideRequest = (await import("../models/RideRequest.js")).default;
        M.Notification = (await import("../models/Notification.js")).default;
        M.IdPhoto = (await import("../models/IdPhoto.js")).default;
        M.College = (await import("../models/College.js")).default;
        M.AuditLog = (await import("../models/AuditLog.js")).default;
        M.rules = await import("../lib/safetyRules.js");
        M.time = await import("../lib/time.js");
        const app = express();
        app.use(express.json());
        app.use("/api/safety", requireAuth, (await import("./safety.js")).default);
        app.use("/api/admin", requireAuth, (await import("./admin.js")).default);
        app.use("/api/rides", requireAuth, (await import("./rides.js")).default);
        app.use("/api/groups", requireAuth, (await import("./groups.js")).default);
        await new Promise((ok) => (server = app.listen(0, ok)));
        base = `http://localhost:${server.address().port}`;
        await M.User.create({ firebaseUid: ADMIN.uid, name: "Boss", email: ADMIN.email, gender: "female", verificationStatus: "verified" });
    })();
    return ready;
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

// A verified person. `.who` is what the request headers need, `.id` their database id.
async function person(name) {
    const n = ++counter;
    const doc = await M.User.create({ firebaseUid: `u${n}`, name, email: `u${n}@x.test`, gender: "female", verificationStatus: "verified" });
    return { doc, id: String(doc._id), who: { uid: `u${n}`, email: `u${n}@x.test` }, name };
}

const point = { label: "x", location: { type: "Point", coordinates: [72.5, 23] } };
const ask = (u, over = {}) => M.RideRequest.create({ user: u.doc._id, role: "joining", mode: "cab", src: point, dst: point, date: "2026-12-15", earliest: "16:00", latest: "17:00", ...over });
const member = (u, q) => ({ user: u.doc._id, request: q._id, status: "accepted" });
const report = (from, about, reason, extra = {}) => call(from.who, "POST", "/api/safety/report", { userId: about.id, reason, ...extra });
const adminList = async () => (await call(ADMIN, "GET", "/api/admin/reports")).body;
const adminCount = async () => (await call(ADMIN, "GET", "/api/admin/reports/summary")).body.open;
const notesFor = (u, type) => M.Notification.find({ user: u.doc._id, ...(type && { type }) });
const forPerson = (list, p) => list.filter((r) => r.reported.id === p.id);

test("reports: duplicate check, group check, admin alerts, admin list and review, non-admin 403", opts, async () => {
    await setup();
    const [asha, ravi, mira] = [await person("Asha"), await person("Ravi"), await person("Mira")];
    const [qa, qr, qm] = [await ask(asha), await ask(ravi), await ask(mira)];
    const withRavi = await M.RideGroup.create({ driverRequest: qr._id, proposedBy: ravi.doc._id, status: "confirmed", members: [member(asha, qa), member(ravi, qr)] });
    const withoutRavi = await M.RideGroup.create({ driverRequest: qm._id, proposedBy: mira.doc._id, status: "confirmed", members: [member(asha, qa), member(mira, qm)] });
    const boss = await M.User.findOne({ firebaseUid: ADMIN.uid });
    await M.Notification.deleteMany({});

    // the group must include both people
    let r = await report(asha, ravi, "unsafe", { groupId: String(withoutRavi._id) });
    assert.equal(r.status, 400);
    r = await report(asha, ravi, "unsafe", { groupId: "nonsense" });
    assert.equal(r.status, 400);
    assert.equal(await M.Report.countDocuments({ reporter: asha.doc._id }), 0);

    // a good report is saved and every admin hears about it
    r = await report(asha, ravi, "unsafe", { details: "drove too fast", groupId: String(withRavi._id) });
    assert.equal(r.status, 201);
    const saved = await M.Report.findById(r.body.id);
    assert.equal(saved.status, "open");
    const alerts = await M.Notification.find({ type: "report" });
    assert.equal(alerts.length, 1);
    assert.equal(String(alerts[0].user), String(boss._id));
    assert.match(alerts[0].text, /Asha reported Ravi \(Unsafe behaviour\)/);
    assert.ok(!alerts[0].text.includes("drove too fast"));
    assert.equal(alerts[0].link, "/admin#reports");

    // the same person again while it is still open: 409 with a friendly message, nothing saved or sent
    r = await report(asha, ravi, "spam");
    assert.equal(r.status, 409);
    assert.match(r.body.error, /already reported/);
    assert.equal(await M.Report.countDocuments({ reporter: asha.doc._id, reported: ravi.doc._id }), 1);
    assert.equal(await M.Notification.countDocuments({ type: "report" }), 1);

    // a different person is fine
    assert.equal((await report(asha, mira, "fake_profile")).status, 201);

    // non-admins and signed-out callers are kept out of every admin report and suspension route
    for (const who of [asha.who, ravi.who, null]) {
        const want = who ? 403 : 401;
        assert.equal((await call(who, "GET", "/api/admin/reports")).status, want);
        assert.equal((await call(who, "GET", "/api/admin/reports/summary")).status, want);
        assert.equal((await call(who, "PATCH", `/api/admin/reports/${saved._id}`, { status: "reviewed" })).status, want);
        assert.equal((await call(who, "POST", `/api/admin/users/${ravi.id}/suspend`)).status, want);
        assert.equal((await call(who, "POST", `/api/admin/users/${ravi.id}/lift-suspension`)).status, want);
    }
    assert.equal((await M.Report.findById(saved._id)).status, "open"); // the 403 PATCH changed nothing
    assert.equal(await M.User.countDocuments({ suspendedUntil: { $exists: true } }), 0); // nor did the 403 suspends

    // admin list: open first, names, counts, ride info
    r = await adminList();
    const mine = r.filter((x) => [ravi.id, mira.id].includes(x.reported.id));
    assert.equal(mine.length, 2);
    assert.ok(mine.every((x) => x.status === "open"));
    const onRavi = mine.find((x) => x.reported.name === "Ravi");
    assert.equal(onRavi.reporter.name, "Asha");
    assert.equal(onRavi.reason, "unsafe");
    assert.equal(onRavi.details, "drove too fast");
    assert.equal(onRavi.groupId, String(withRavi._id));
    assert.equal(onRavi.reported.totalReports, 1);
    assert.equal(onRavi.reported.distinctReporters, 1);
    assert.equal(onRavi.ride.date, "2026-12-15");

    // review: bad input, then mark reviewed
    assert.equal((await call(ADMIN, "PATCH", `/api/admin/reports/${saved._id}`, { status: "deleted" })).status, 400);
    assert.equal((await call(ADMIN, "PATCH", "/api/admin/reports/nonsense", { status: "reviewed" })).status, 404);
    const before = await adminCount();
    r = await call(ADMIN, "PATCH", `/api/admin/reports/${saved._id}`, { status: "reviewed" });
    assert.equal(r.body.status, "reviewed");
    const after1 = await M.Report.findById(saved._id);
    assert.equal(after1.reviewedBy, ADMIN.uid);
    assert.ok(after1.reviewedAt);
    assert.equal(await adminCount(), before - 1);

    // reviewed ones sort after open ones
    r = await adminList();
    const statuses = r.map((x) => x.status);
    assert.equal(statuses.indexOf("reviewed") > statuses.lastIndexOf("open"), true);

    // once reviewed, the same person can be reported again; the total for that person goes up
    assert.equal((await report(asha, ravi, "harassment")).status, 201);
    r = forPerson(await adminList(), ravi);
    assert.ok(r.every((x) => x.reported.totalReports === 2));
    assert.ok(r.every((x) => x.reported.distinctReporters === 1)); // still one person

    // reopen clears the review marks
    r = await call(ADMIN, "PATCH", `/api/admin/reports/${saved._id}`, { status: "open" });
    assert.equal(r.body.status, "open");
    const reopened = await M.Report.findById(saved._id);
    assert.equal(reopened.reviewedAt, undefined);
    assert.equal(reopened.reviewedBy, "");

    // with no admins configured the report still goes through, nobody is notified
    process.env.ADMIN_EMAILS = "";
    await M.Notification.deleteMany({ type: "report" });
    const loner = await person("Loner");
    assert.equal((await report(asha, loner, "harassment")).status, 201);
    assert.equal(await M.Notification.countDocuments({ type: "report" }), 0);
    process.env.ADMIN_EMAILS = ADMIN.email;
});

test("which reports admins see: three reasons at once, the others only after a second person reports", opts, async () => {
    await setup();
    const reporters = [await person("R1"), await person("R2")];
    const [admin] = await M.User.find({ firebaseUid: ADMIN.uid });
    const alertsFor = (victim) => M.Notification.find({ user: admin._id, type: "report", text: new RegExp(`reported ${victim.name} `) });

    // harassment, unsafe and fake_profile show up straight away, with an alert
    for (const reason of ["harassment", "unsafe", "fake_profile"]) {
        const victim = await person(`Vis-${reason}`);
        const before = await adminCount();
        assert.equal((await report(reporters[0], victim, reason)).status, 201);
        assert.equal(forPerson(await adminList(), victim).length, 1, `${reason} is visible`);
        assert.equal(await adminCount(), before + 1, `${reason} counts in the badge`);
        assert.equal((await alertsFor(victim)).length, 1, `${reason} alerts admins`);
    }

    // spam, no_show and other are saved but hidden: not listed, not counted, no alert
    for (const reason of ["spam", "no_show", "other"]) {
        const victim = await person(`Hid-${reason}`);
        const before = await adminCount();
        assert.equal((await report(reporters[0], victim, reason)).status, 201);
        assert.equal(await M.Report.countDocuments({ reported: victim.doc._id }), 1, `${reason} is saved`);
        assert.equal(forPerson(await adminList(), victim).length, 0, `${reason} is hidden`);
        assert.equal(await adminCount(), before, `${reason} is not counted`);
        assert.equal((await alertsFor(victim)).length, 0, `${reason} sends no alert`);

        // the same person reporting again later (after review) still is one person: stays hidden
        // a second DIFFERENT person: both become visible, and admins hear about it
        assert.equal((await report(reporters[1], victim, "other")).status, 201);
        const shown = forPerson(await adminList(), victim);
        assert.equal(shown.length, 2, `${reason}: both reports visible after a second reporter`);
        assert.ok(shown.every((x) => x.reported.distinctReporters === 2));
        assert.equal(await adminCount(), before + 2);
        const alerts = await alertsFor(victim);
        assert.equal(alerts.length, 1);
        assert.match(alerts[0].text, /2 people have now reported/);
    }
});

test("a report with no status stored (made before the field existed) counts as open", opts, async () => {
    await setup();
    const [a, b] = [await person("OldA"), await person("OldB")];
    const now = new Date();
    // inserted straight into the collection: no `status`, like the old documents
    await M.Report.collection.insertOne({ reporter: a.doc._id, reported: b.doc._id, reason: "unsafe", details: "from before", createdAt: now, updatedAt: now });
    assert.equal((await M.Report.collection.findOne({ reported: b.doc._id })).status, undefined);

    const before = await adminCount();
    const listed = forPerson(await adminList(), b);
    assert.equal(listed.length, 1);
    assert.equal(listed[0].status, "open");
    assert.equal(listed[0].details, "from before");

    // it blocks a duplicate from the same reporter, like any open report
    assert.equal((await report(a, b, "unsafe")).status, 409);

    // and reviewing it takes it out of the count
    assert.equal((await call(ADMIN, "PATCH", `/api/admin/reports/${listed[0].id}`, { status: "reviewed" })).status, 200);
    assert.equal(await adminCount(), before - 1);
});

test("the person who reported hears 'we looked' once, and it never says what was decided", opts, async () => {
    await setup();
    const [a, b] = [await person("Thanks"), await person("Subject")];
    const id = (await report(a, b, "unsafe")).body.id;
    assert.equal((await notesFor(a, "report_reviewed")).length, 0); // nothing yet

    await call(ADMIN, "PATCH", `/api/admin/reports/${id}`, { status: "reviewed" });
    let notes = await notesFor(a, "report_reviewed");
    assert.equal(notes.length, 1);
    assert.equal(notes[0].text, "We looked at your report. Thank you for telling us.");

    // reopen and review again: not sent again
    await call(ADMIN, "PATCH", `/api/admin/reports/${id}`, { status: "open" });
    await call(ADMIN, "PATCH", `/api/admin/reports/${id}`, { status: "reviewed" });
    assert.equal((await notesFor(a, "report_reviewed")).length, 1);

    // the person reported gets nothing about it
    assert.equal((await notesFor(b, "report_reviewed")).length, 0);

    // a new report of its own gets its own thank-you
    const id2 = (await report(a, b, "harassment")).body.id;
    await call(ADMIN, "PATCH", `/api/admin/reports/${id2}`, { status: "reviewed" });
    assert.equal((await notesFor(a, "report_reviewed")).length, 2);
});

test("suspending: gate on post/propose/accept with the end date in IST, browsing open, groups left, lifting, expiry", opts, async () => {
    await setup();
    const [v, d, e, other] = [await person("Sus"), await person("Driver"), await person("Rider"), await person("Bystander")];
    const [qv, qd, qe] = [await ask(v), await ask(d, { role: "offering", seats: 2 }), await ask(e)];
    const confirmed = await M.RideGroup.create({ driverRequest: qd._id, proposedBy: d.doc._id, status: "confirmed", members: [member(d, qd), member(e, qe), member(v, qv)] });
    const open = await ask(v, { date: "2099-01-01" }); // an open request of the suspended person
    await M.RideRequest.updateOne({ _id: qv._id }, { status: "matched" });

    // only admins can do it
    assert.equal((await call(other.who, "POST", `/api/admin/users/${v.id}/suspend`)).status, 403);
    assert.equal((await call(ADMIN, "POST", "/api/admin/users/nonsense/suspend")).status, 404);
    const boss = await M.User.findOne({ firebaseUid: ADMIN.uid });
    assert.equal((await call(ADMIN, "POST", `/api/admin/users/${boss._id}/suspend`)).status, 400); // admins can't be suspended here

    const t0 = Date.now();
    const r = await call(ADMIN, "POST", `/api/admin/users/${v.id}/suspend`);
    assert.equal(r.status, 200);
    const stored = await M.User.findById(v.doc._id);
    const end = stored.suspendedUntil;
    assert.ok(Math.abs(end.getTime() - (t0 + 7 * DAY)) < 60_000, "7 days");
    assert.equal(stored.suspendedBy, ADMIN.uid);

    // they are out of the group (like leaving) and their open requests are cancelled
    const grp = await M.RideGroup.findById(confirmed._id);
    assert.deepEqual(grp.members.map((m) => String(m.user)).sort(), [d.id, e.id].sort());
    assert.equal(grp.status, "confirmed"); // the others can still ride
    assert.equal((await M.RideRequest.findById(open._id)).status, "cancelled");

    // they are told, with the end date in IST, and nothing about who reported them
    const [note] = await notesFor(v, "suspended");
    assert.ok(note.text.includes(`suspended until ${M.rules.formatIST(end)}`));
    assert.ok(!/report/i.test(note.text));

    // 403 with code "suspended" and the end date on all three actions
    const tomorrow = M.time.addDays(M.time.todayIST(), 1);
    const ride = { role: "joining", mode: "cab", seats: 0, src: { label: "a", lat: 23, lng: 72.5 }, dst: { label: "b", lat: 23.1, lng: 72.6 }, date: tomorrow, earliest: "09:00", latest: "10:00", distanceKm: 5 };
    for (const [method, path, body] of [
        ["POST", "/api/rides", ride],
        ["POST", "/api/groups/propose", { requestId: String(open._id) }],
        ["POST", `/api/groups/${confirmed._id}/accept`, {}],
    ]) {
        const blocked = await call(v.who, method, path, body);
        assert.equal(blocked.status, 403, path);
        assert.equal(blocked.body.code, "suspended", path);
        assert.ok(blocked.body.error.includes(M.rules.formatIST(end)), path);
        assert.match(blocked.body.error, / IST/);
    }
    // browsing still works
    assert.equal((await call(v.who, "GET", "/api/groups")).status, 200);
    assert.equal((await call(v.who, "GET", "/api/rides/mine")).status, 200);

    // already suspended: a second suspend does not extend it
    assert.equal((await call(ADMIN, "POST", `/api/admin/users/${v.id}/suspend`)).status, 409);
    assert.equal((await M.User.findById(v.doc._id)).suspendedUntil.getTime(), end.getTime());

    // lifting
    assert.equal((await call(ADMIN, "POST", `/api/admin/users/${v.id}/lift-suspension`)).status, 200);
    assert.equal((await call(ADMIN, "POST", `/api/admin/users/${v.id}/lift-suspension`)).status, 409); // not suspended now
    assert.equal((await call(v.who, "POST", "/api/rides", ride)).status, 201);

    // ending by itself: suspend, then move the end date into the past; no job, no admin
    await call(ADMIN, "POST", `/api/admin/users/${v.id}/suspend`);
    assert.equal((await call(v.who, "POST", "/api/rides", ride)).status, 403);
    await M.User.updateOne({ _id: v.doc._id }, { suspendedUntil: new Date(Date.now() - 1000) });
    assert.equal((await call(v.who, "POST", "/api/rides", ride)).status, 201);
});

test("auto-suspend: 5 different reporters within 30 days, once, not for one person or for old reports", opts, async () => {
    await setup();

    // 5 different people (hidden reason, so it also shows the count ignores visibility)
    const victim = await person("Auto");
    const [dr, ex] = [await person("AutoDriver"), await person("AutoRider")];
    const [qv, qd, qe] = [await ask(victim), await ask(dr, { role: "offering", seats: 2 }), await ask(ex)];
    const group = await M.RideGroup.create({ driverRequest: qd._id, proposedBy: dr.doc._id, status: "confirmed", members: [member(dr, qd), member(ex, qe), member(victim, qv)] });
    const crowd = [];
    for (let i = 0; i < 6; i++) crowd.push(await person(`Crowd${i}`));
    for (let i = 0; i < 4; i++) {
        await report(crowd[i], victim, "spam");
        assert.equal((await M.User.findById(victim.doc._id)).suspendedUntil, undefined, `not after ${i + 1} reporters`);
    }
    await report(crowd[4], victim, "spam");
    const suspended = await M.User.findById(victim.doc._id);
    assert.ok(suspended.suspendedUntil > new Date(), "suspended at the fifth different reporter");
    assert.equal(suspended.suspendedBy, "auto");
    assert.ok(Math.abs(suspended.suspendedUntil.getTime() - (Date.now() + 7 * DAY)) < 60_000);
    assert.equal((await notesFor(victim, "suspended")).length, 1);
    assert.ok(!(await notesFor(victim, "suspended"))[0].text.includes("Crowd"), "never names a reporter");
    assert.deepEqual((await M.RideGroup.findById(group._id)).members.map((m) => String(m.user)).sort(), [dr.id, ex.id].sort());

    // a sixth reporter does not extend it or notify again
    const endBefore = suspended.suspendedUntil.getTime();
    await report(crowd[5], victim, "spam");
    assert.equal((await M.User.findById(victim.doc._id)).suspendedUntil.getTime(), endBefore);
    assert.equal((await notesFor(victim, "suspended")).length, 1);

    // after it ends by itself, one more report is not enough: it needs 5 NEW people
    await M.User.updateOne({ _id: victim.doc._id }, { suspendedUntil: new Date(Date.now() - 1000) });
    const late = await person("Late");
    await report(late, victim, "spam");
    assert.equal((await M.User.findById(victim.doc._id)).suspendedUntil.getTime() < Date.now(), true, "not suspended again by one new report");
    assert.equal((await notesFor(victim, "suspended")).length, 1);

    // 5 reports from ONE person do not suspend (each one has to be reviewed before the next is allowed)
    const target = await person("TargetOfOne");
    const lone = await person("Lone");
    for (let i = 0; i < 5; i++) {
        const r = await report(lone, target, "harassment");
        assert.equal(r.status, 201, `report ${i + 1}`);
        await call(ADMIN, "PATCH", `/api/admin/reports/${r.body.id}`, { status: "reviewed" });
    }
    assert.equal(await M.Report.countDocuments({ reported: target.doc._id }), 5);
    assert.equal((await M.User.findById(target.doc._id)).suspendedUntil, undefined);

    // reports older than 30 days do not count: 4 old ones + 1 new one is only 1 recent
    const old = await person("OldReports");
    const longAgo = new Date(Date.now() - 40 * DAY);
    for (let i = 0; i < 4; i++) {
        const p = await person(`Old${i}`);
        await M.Report.collection.insertOne({ reporter: p.doc._id, reported: old.doc._id, reason: "spam", details: "", status: "open", createdAt: longAgo, updatedAt: longAgo });
    }
    await report(await person("NewOne"), old, "spam");
    assert.equal(await M.Report.countDocuments({ reported: old.doc._id }), 5);
    assert.equal((await M.User.findById(old.doc._id)).suspendedUntil, undefined);

    // the admin page shows how many different people reported them
    const listed = forPerson(await adminList(), victim);
    assert.ok(listed.length > 0);
    assert.ok(listed.every((x) => x.reported.distinctReporters === 7));
    assert.equal(forPerson(await adminList(), target).every((x) => x.reported.suspendedUntil === null), true);
});

test("admin actions are written to an audit trail that only admins can read", opts, async () => {
    await setup();
    await M.AuditLog.deleteMany({});
    const [asha, ravi, pendingA, pendingB] = [await person("AuditAsha"), await person("AuditRavi"), await person("PendingOne"), await person("PendingTwo")];
    for (const p of [pendingA, pendingB]) {
        await M.User.updateOne({ _id: p.doc._id }, { verificationStatus: "pending" });
        await M.IdPhoto.create({ user: p.doc._id, contentType: "image/jpeg", data: Buffer.from("x".repeat(300)) });
    }
    const college = await M.College.create({ name: "Test Institute", normalizedName: `test-institute-${Date.now()}`, city: "Surat", location: { type: "Point", coordinates: [72.8, 21.2] }, status: "pending" });
    const reportId = (await report(asha, ravi, "unsafe")).body.id;

    const adminId = (await M.User.findOne({ firebaseUid: ADMIN.uid }))._id;
    await call(ADMIN, "POST", `/api/admin/verifications/${pendingA.id}/approve`);
    await call(ADMIN, "POST", `/api/admin/verifications/${pendingB.id}/reject`, { reason: "photo is blurry" });
    await call(ADMIN, "POST", `/api/admin/colleges/${college._id}/approve`);
    await call(ADMIN, "PATCH", `/api/admin/reports/${reportId}`, { status: "reviewed" });
    await call(ADMIN, "PATCH", `/api/admin/reports/${reportId}`, { status: "open" });
    await call(ADMIN, "POST", `/api/admin/users/${ravi.id}/suspend`);
    await call(ADMIN, "POST", `/api/admin/users/${ravi.id}/lift-suspension`);
    // a refused action leaves no line
    await call(ADMIN, "POST", `/api/admin/verifications/${pendingA.id}/approve`); // not pending any more: 404

    const r = await call(ADMIN, "GET", "/api/admin/audit");
    assert.equal(r.status, 200);
    const lines = r.body;
    assert.deepEqual(lines.map((l) => l.action), [
        "suspension_lifted", "user_suspended", "report_reopened", "report_reviewed", "college_approved", "verification_rejected", "verification_approved",
    ]); // newest first
    assert.ok(lines.every((l) => l.who === "Boss"));
    const by = Object.fromEntries(lines.map((l) => [l.action, l]));
    assert.equal(by.verification_approved.target, "PendingOne");
    assert.equal(by.verification_rejected.target, "PendingTwo");
    assert.equal(by.verification_rejected.note, "photo is blurry");
    assert.equal(by.college_approved.target, "Test Institute");
    assert.equal(by.user_suspended.target, "AuditRavi");
    assert.equal(by.user_suspended.note, "7 days");
    assert.equal(by.report_reviewed.target, "AuditRavi");
    assert.ok(by.verification_approved.at);

    // automatic suspensions are logged as such
    const victim = await person("AutoAudit");
    for (let i = 0; i < 5; i++) await report(await person(`AutoAuditor${i}`), victim, "spam");
    const auto = (await call(ADMIN, "GET", "/api/admin/audit")).body[0];
    assert.equal(auto.action, "user_suspended");
    assert.equal(auto.who, "automatically");
    assert.equal(auto.target, "AutoAudit");

    // only admins read it
    assert.equal((await call(asha.who, "GET", "/api/admin/audit")).status, 403);
    assert.equal((await call(null, "GET", "/api/admin/audit")).status, 401);

    // a person who is later deleted shows as "Deleted user" in the log (names are looked up, not copied)
    await M.User.updateOne({ _id: ravi.doc._id }, { name: "Deleted user" });
    const after = (await call(ADMIN, "GET", "/api/admin/audit")).body.find((l) => l.action === "report_reviewed");
    assert.equal(after.target, "Deleted user");
    assert.ok(adminId);
});
