import { test } from "node:test";
import assert from "node:assert/strict";
import { requireNotSuspended, requireVerified } from "./profile.js";
import { whyBlocked } from "../lib/verification.js";
import ridesRouter from "../routes/rides.js";
import groupsRouter from "../routes/groups.js";
import matchesRouter from "../routes/matches.js";
import adminRouter from "../routes/admin.js";

function run(me) {
    const out = { nexted: false };
    requireVerified({ me }, { status: (c) => ({ json: (b) => Object.assign(out, { code: c, body: b }) }) }, () => (out.nexted = true));
    return out;
}

test("verified people pass", () => {
    assert.equal(run({ verificationStatus: "verified" }).nexted, true);
    assert.equal(whyBlocked({ verificationStatus: "verified" }), null);
});

test("unverified, pending and rejected people are refused with 403 and a clear reason", () => {
    for (const status of ["unverified", "pending", "rejected"]) {
        const out = run({ verificationStatus: status });
        assert.equal(out.code, 403, status);
        assert.equal(out.nexted, false, status);
        assert.equal(out.body.code, "not_verified");
        assert.equal(out.body.verificationStatus, status);
        assert.ok(out.body.error.length > 10);
    }
});

test("the message fits the state, and a rejection shows the reason", () => {
    assert.match(whyBlocked({ verificationStatus: "unverified" }), /Upload a photo/);
    assert.match(whyBlocked({ verificationStatus: "pending" }), /being reviewed/);
    assert.match(whyBlocked({ verificationStatus: "rejected", verificationNote: "photo is blurry" }), /photo is blurry/);
});

test("an unknown status is treated as not verified", () => {
    assert.equal(run({ verificationStatus: "whatever" }).code, 403);
    assert.equal(run({}).code, 403);
});

// Which handlers sit on a route, e.g. find(rides, "post", "/")
const routeOf = (router, method, path) => router.stack.find((l) => l.route?.path === path && l.route.methods[method])?.route;
const gated = (route) => route.stack.some((l) => l.handle === requireVerified);

test("posting a request, proposing and accepting a group are enforced on the server", () => {
    assert.ok(gated(routeOf(ridesRouter, "post", "/")), "POST /api/rides");
    assert.ok(gated(routeOf(groupsRouter, "post", "/propose")), "POST /api/groups/propose");
    assert.ok(gated(routeOf(groupsRouter, "post", "/:id/accept")), "POST /api/groups/:id/accept");
});

const suspendGated = (route) => route.stack.some((l) => l.handle === requireNotSuspended);

test("posting, proposing and accepting also refuse people who are suspended", () => {
    assert.ok(suspendGated(routeOf(ridesRouter, "post", "/")), "POST /api/rides");
    assert.ok(suspendGated(routeOf(groupsRouter, "post", "/propose")), "POST /api/groups/propose");
    assert.ok(suspendGated(routeOf(groupsRouter, "post", "/:id/accept")), "POST /api/groups/:id/accept");
});

test("browsing, declining and leaving stay open to suspended people", () => {
    assert.ok(!suspendGated(routeOf(matchesRouter, "get", "/")));
    assert.ok(!suspendGated(routeOf(groupsRouter, "get", "/")));
    assert.ok(!suspendGated(routeOf(ridesRouter, "get", "/mine")));
    assert.ok(!suspendGated(routeOf(groupsRouter, "post", "/:id/decline")));
});

test("the admin suspend routes exist", () => {
    assert.ok(routeOf(adminRouter, "post", "/users/:userId/suspend"));
    assert.ok(routeOf(adminRouter, "post", "/users/:userId/lift-suspension"));
});

test("browsing stays open to people who aren't verified yet", () => {
    assert.ok(!gated(routeOf(matchesRouter, "get", "/")), "GET /api/matches");
    assert.ok(!gated(routeOf(groupsRouter, "get", "/")), "GET /api/groups");
    assert.ok(!gated(routeOf(ridesRouter, "get", "/mine")), "GET /api/rides/mine");
    assert.ok(!gated(routeOf(groupsRouter, "post", "/:id/decline")), "declining or leaving");
});

test("admin review routes exist: approve, and reject which needs a reason", () => {
    assert.ok(routeOf(adminRouter, "post", "/verifications/:userId/approve"));
    assert.ok(routeOf(adminRouter, "post", "/verifications/:userId/reject"));
});
