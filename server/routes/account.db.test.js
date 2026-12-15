// End-to-end tests of consent and account deletion on a throwaway database (hs_scratch_*, dropped at the end).
// Only runs when asked:   npm run test:db
import "dotenv/config";
import { test, after } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import mongoose from "mongoose";
import express from "express";

const enabled = process.env.RUN_DB_TESTS === "1";
const opts = { skip: enabled ? false : "set RUN_DB_TESTS=1 (npm run test:db) to run" };

let server, base, ready;
const M = {};
let n = 0;

function setup() {
    ready ??= (async () => {
        process.env.ALLOW_DEV_AUTH = "true";
        process.env.NODE_ENV = "test";
        await mongoose.connect(process.env.MONGODB_URI, { dbName: `hs_scratch_account_${crypto.randomBytes(4).toString("hex")}` });
        const { requireAuth } = await import("../middleware/auth.js");
        for (const name of ["User", "RideRequest", "RideGroup", "UsualRide", "Notification", "IdPhoto", "ChatMessage", "Rating", "Report"]) {
            M[name] = (await import(`../models/${name}.js`)).default;
        }
        const app = express();
        app.use(express.json());
        app.use("/api/users", requireAuth, (await import("./users.js")).default);
        app.use("/api/groups", requireAuth, (await import("./groups.js")).default);
        app.use("/api/safety", requireAuth, (await import("./safety.js")).default);
        app.use("/api/notifications", requireAuth, (await import("./notifications.js")).default);
        await new Promise((ok) => (server = app.listen(0, ok)));
        base = `http://localhost:${server.address().port}`;
    })();
    return ready;
}

after(async () => {
    server?.close();
    if (mongoose.connection.readyState === 1 && mongoose.connection.name.startsWith("hs_scratch_")) await mongoose.connection.dropDatabase();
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
const person = async (name) => {
    const k = ++n;
    const doc = await M.User.create({ firebaseUid: `a${k}`, name, email: `a${k}@x.test`, gender: "female", college: "Some College", upiId: "me@bank", verificationStatus: "verified" });
    return { doc, id: doc._id, who: { uid: `a${k}`, email: `a${k}@x.test` } };
};

test("sign-up needs agreement to the terms; people who signed up earlier agree later", opts, async () => {
    await setup();
    const who = { uid: "fresh1", email: "fresh1@x.test" };
    let r = await call(who, "POST", "/api/users/me", { name: "Fresh", gender: "female" });
    assert.equal(r.status, 400);
    assert.match(r.body.error, /Terms and the Privacy Policy/);
    assert.equal(await M.User.countDocuments({ firebaseUid: "fresh1" }), 0, "nothing is created without agreement");

    r = await call(who, "POST", "/api/users/me", { name: "Fresh", gender: "female", acceptTerms: true });
    assert.equal(r.status, 201);
    assert.equal(r.body.consentAccepted, true);
    const stored = await M.User.findOne({ firebaseUid: "fresh1" });
    assert.ok(stored.consentAt);
    assert.ok(stored.consentVersion);

    // editing the profile later doesn't ask again
    r = await call(who, "POST", "/api/users/me", { name: "Fresh Two" });
    assert.equal(r.status, 201);
    assert.equal(r.body.name, "Fresh Two");

    // an account from before the policy has no consent; it can agree with one call
    const old = await person("Old Timer");
    r = await call(old.who, "GET", "/api/users/me");
    assert.equal(r.body.consentAccepted, false);
    r = await call(old.who, "POST", "/api/users/me/consent");
    assert.equal(r.body.consentAccepted, true);
});

test("deleting an account removes the person's data and keeps other people's rides working", opts, async () => {
    await setup();
    const [me, mate, driver] = [await person("Leaving Person"), await person("Stays Person"), await person("Driver Person")];
    const point = (label, lng, lat) => ({ label, location: { type: "Point", coordinates: [lng, lat] } });
    const exactHome = point("Plot 4, Some Road, Adajan, Surat, Gujarat, 395009, India", 72.81234, 21.19876);
    const exactCollege = point("Gate 2, Campus Road, Vesu, Surat, Gujarat, 395007, India", 72.77777, 21.14444);
    const ask = (u, over = {}) => M.RideRequest.create({ user: u.id, role: "joining", mode: "cab", src: exactHome, dst: exactCollege, date: "2026-12-10", earliest: "09:00", latest: "10:00", distanceKm: 8, ...over });
    const [qMe, qMate, qDriver] = [await ask(me), await ask(mate), await ask(driver, { role: "offering", seats: 2 })];
    const m = (u, q) => ({ user: u.id, request: q._id, status: "accepted" });

    // a finished ride with other people in it, a live ride, an unshared request, and the rest of their data
    const finished = await M.RideGroup.create({ driverRequest: qDriver._id, proposedBy: driver.id, status: "completed", members: [m(driver, qDriver), m(mate, qMate), m(me, qMe)] });
    const [qLive, qLiveMate, qLiveDriver] = [await ask(me, { date: "2099-01-01" }), await ask(mate, { date: "2099-01-01" }), await ask(driver, { date: "2099-01-01", role: "offering", seats: 2 })];
    const live = await M.RideGroup.create({ driverRequest: qLiveDriver._id, proposedBy: driver.id, status: "confirmed", members: [m(driver, qLiveDriver), m(mate, qLiveMate), m(me, qLive)] });
    const lonely = await ask(me, { date: "2099-02-02" });
    await M.UsualRide.create({ user: me.id, role: "joining", mode: "cab", src: exactHome, dst: exactCollege, earliest: "09:00", latest: "10:00", days: [1] });
    await M.Notification.create({ user: me.id, type: "x", text: "hello" });
    await M.IdPhoto.create({ user: me.id, contentType: "image/jpeg", data: Buffer.from("fake") });
    await M.ChatMessage.create({ group: finished._id, sender: me.id, text: "my private words" });
    await M.ChatMessage.create({ group: finished._id, sender: mate.id, text: "mate says hi" });
    await M.Rating.create({ group: finished._id, from: mate.id, to: me.id, stars: 5 });
    await M.Rating.create({ group: finished._id, from: me.id, to: mate.id, stars: 4 });
    await M.User.updateOne({ _id: me.id }, { blocked: [mate.id], consentAt: new Date(), consentVersion: "x" });
    const reportFiled = await M.Report.create({ reporter: me.id, reported: mate.id, reason: "other" });

    // nothing happens without the confirmation word, or for strangers
    let r = await call(me.who, "DELETE", "/api/users/me", {});
    assert.equal(r.status, 400);
    r = await call(me.who, "DELETE", "/api/users/me", { confirm: "yes" });
    assert.equal(r.status, 400);
    assert.equal((await M.User.findById(me.id)).name, "Leaving Person");
    assert.equal((await call(null, "DELETE", "/api/users/me", { confirm: "DELETE" })).status, 401);

    r = await call(me.who, "DELETE", "/api/users/me", { confirm: "DELETE" });
    assert.equal(r.status, 200);
    assert.equal(r.body.authDeleted, false, "dev auth: no real sign-in account to delete");

    // the account record is an empty shell
    const shell = await M.User.findById(me.id);
    assert.equal(shell.name, "Deleted user");
    assert.ok(shell.email.endsWith("@deleted.invalid"));
    assert.ok(shell.firebaseUid.startsWith("deleted-"));
    for (const field of ["college", "upiId"]) assert.equal(shell[field], "");
    assert.equal(shell.blocked.length, 0);
    assert.equal(shell.collegeRef, undefined);
    assert.equal(shell.consentAt, undefined);
    assert.ok(shell.deletedAt);

    // their data is gone
    assert.equal(await M.IdPhoto.countDocuments({ user: me.id }), 0);
    assert.equal(await M.Notification.countDocuments({ user: me.id }), 0);
    assert.equal(await M.UsualRide.countDocuments({ user: me.id }), 0);
    assert.equal(await M.ChatMessage.countDocuments({ sender: me.id }), 0);
    assert.equal(await M.Rating.countDocuments({ to: me.id }), 0);
    assert.equal(await M.RideRequest.countDocuments({ _id: lonely._id }), 0, "a request nobody shared is deleted");

    // the finished ride keeps their request, with the address cut down to the wider area (no street, ~550 m grid)
    const kept = await M.RideRequest.findById(qMe._id);
    assert.equal(kept.src.label, "Adajan, Surat, Gujarat, 395009, India");
    assert.notEqual(kept.src.location.coordinates[0], 72.81234);
    assert.ok(Math.abs(kept.src.location.coordinates[0] - 72.81234) < 0.003);
    assert.equal(kept.src.label.includes("Plot 4"), false);

    // they are out of the live ride, which carries on for the others
    const liveAfter = await M.RideGroup.findById(live._id);
    assert.deepEqual(liveAfter.members.map((x) => String(x.user)).sort(), [String(driver.id), String(mate.id)].sort());

    // what they said to others and filed for safety stays, without any name
    assert.equal(await M.ChatMessage.countDocuments({ sender: mate.id }), 1);
    assert.equal(await M.Rating.countDocuments({ from: me.id }), 1);
    assert.ok(await M.Report.findById(reportFiled._id));

    // other people's pages still work, and show "Deleted user"
    r = await call(mate.who, "GET", `/api/groups/${finished._id}`);
    assert.equal(r.status, 200);
    assert.ok(JSON.stringify(r.body).includes("Deleted user"));
    assert.ok(!JSON.stringify(r.body).includes("Leaving Person"));
    assert.equal((await call(mate.who, "GET", "/api/groups")).status, 200);

    // signing in again with the same account starts from nothing
    assert.equal((await call(me.who, "GET", "/api/users/me")).status, 404);
});

test("clearing notifications removes mine only", opts, async () => {
    await setup();
    const [a, b] = [await person("Clear A"), await person("Clear B")];
    await M.Notification.create([{ user: a.id, type: "x", text: "one" }, { user: a.id, type: "x", text: "two" }, { user: b.id, type: "x", text: "keep" }]);
    let r = await call(a.who, "GET", "/api/notifications");
    assert.equal(r.body.items.length, 2);
    r = await call(a.who, "DELETE", "/api/notifications");
    assert.equal(r.status, 200);
    assert.equal(r.body.cleared, 2);
    assert.equal((await call(a.who, "GET", "/api/notifications")).body.items.length, 0);
    assert.equal(await M.Notification.countDocuments({ user: b.id }), 1);
    assert.equal((await call(null, "DELETE", "/api/notifications")).status, 401);
});

test("blocks can be listed and undone", opts, async () => {
    await setup();
    const [a, b] = [await person("Blocker"), await person("Blocked One")];
    assert.deepEqual((await call(a.who, "GET", "/api/safety/blocked")).body, []);
    assert.equal((await call(a.who, "POST", "/api/safety/block", { userId: String(b.id) })).status, 200);
    let list = (await call(a.who, "GET", "/api/safety/blocked")).body;
    assert.deepEqual(list.map((x) => x.name), ["Blocked One"]);

    assert.equal((await call(a.who, "DELETE", `/api/safety/block/${b.id}`)).status, 200);
    assert.deepEqual((await call(a.who, "GET", "/api/safety/blocked")).body, []);
    assert.equal((await M.User.findById(a.id)).blocked.length, 0);

    // somebody else's block list is theirs alone
    await call(b.who, "POST", "/api/safety/block", { userId: String(a.id) });
    await call(a.who, "DELETE", `/api/safety/block/${b.id}`);
    assert.equal((await call(b.who, "GET", "/api/safety/blocked")).body.length, 1);
    assert.equal((await call(null, "GET", "/api/safety/blocked")).status, 401);
});
