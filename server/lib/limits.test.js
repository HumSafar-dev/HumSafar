import { test } from "node:test";
import assert from "node:assert/strict";
import User from "../models/User.js";
import RideRequest from "../models/RideRequest.js";
import UsualRide from "../models/UsualRide.js";
import Notification from "../models/Notification.js";

const bad = (doc, path) => doc.validateSync()?.errors?.[path];

test("profile fields have length limits", () => {
    const ok = { firebaseUid: "u", email: "a@x.test", name: "A".repeat(100), upiId: "u".repeat(60) };
    assert.equal(new User(ok).validateSync(), undefined);
    assert.ok(bad(new User({ ...ok, name: "A".repeat(101) }), "name"));
    assert.ok(bad(new User({ ...ok, upiId: "u".repeat(61) }), "upiId"));
});

test("address labels on requests have a length limit", () => {
    const point = (label) => ({ label, location: { type: "Point", coordinates: [72, 23] } });
    const base = { user: "6561f0a5c5d4f1a1b2c3d4e5", role: "joining", mode: "cab", date: "2026-12-15", earliest: "09:00", latest: "10:00" };
    assert.equal(new RideRequest({ ...base, src: point("x".repeat(300)), dst: point("y") }).validateSync(), undefined);
    assert.ok(bad(new RideRequest({ ...base, src: point("x".repeat(301)), dst: point("y") }), "src.label"));
    assert.ok(bad(new UsualRide({ user: base.user, role: "joining", mode: "cab", earliest: "09:00", latest: "10:00", days: [1], src: point("x".repeat(301)), dst: point("y") }), "src.label"));
});

test("the fields we look people and requests up by are indexed", () => {
    const has = (model, keys) => model.schema.indexes().some(([spec]) => Object.keys(spec).join() === keys) || !!model.schema.path(keys.split(",")[0])?._index;
    assert.ok(has(RideRequest, "user,status,createdAt"));
    assert.ok(has(User, "email"));
    assert.ok(has(Notification, "user,createdAt"));
});
