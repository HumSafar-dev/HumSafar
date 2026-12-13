import { test } from "node:test";
import assert from "node:assert/strict";
import { computeGroups, isCompatible, capacityOf, haversineKm } from "./matching.js";

const SRC = { lat: 21.1702, lng: 72.8311 };
const SRC_NEAR = { lat: 21.1755, lng: 72.8347 }; // ~0.7 km from SRC
const SRC_MID = { lat: 21.1850, lng: 72.8311 }; // ~1.65 km from SRC
const SRC_FAR = { lat: 21.25, lng: 72.92 }; // ~12 km
const DST = { lat: 21.1959, lng: 72.7933 };
const DST_NEAR = { lat: 21.2005, lng: 72.797 };

let n = 0;
function req(over = {}) {
    n += 1;
    return {
        id: `r${n}`,
        userId: `u${n}`,
        gender: "female",
        role: "joining",
        mode: "cab",
        seats: 0,
        sameGenderOnly: false,
        detourOk: false,
        src: SRC_NEAR,
        dst: DST_NEAR,
        date: "2026-03-02",
        earliest: 540,
        latest: 570,
        excluded: [],
        ...over,
    };
}
const driver = (over) => req({ role: "offering", seats: 3, src: SRC, dst: DST, ...over });

test("haversine is roughly right", () => {
    const d = haversineKm(SRC, SRC_NEAR);
    assert.ok(d > 0.5 && d < 0.9, `got ${d}`);
});

test("compatible: same date, mode, close, overlapping time", () => {
    assert.equal(isCompatible(driver(), req()), true);
});

test("different date is not compatible", () => {
    assert.equal(isCompatible(driver(), req({ date: "2026-03-03" })), false);
});

test("different mode is not compatible", () => {
    assert.equal(isCompatible(driver(), req({ mode: "shared_auto" })), false);
});

test("same user is never matched with themselves", () => {
    assert.equal(isCompatible(driver({ userId: "x" }), req({ userId: "x" })), false);
});

test("gender preference works from either side", () => {
    const male = driver({ gender: "male" });
    assert.equal(isCompatible(male, req({ gender: "female", sameGenderOnly: true })), false);
    assert.equal(isCompatible(driver({ gender: "male", sameGenderOnly: true }), req({ gender: "female" })), false);
    assert.equal(isCompatible(male, req({ gender: "male", sameGenderOnly: true })), true);
});

test("time windows: 30 min gap is ok, 31 is not", () => {
    const d = driver({ earliest: 540, latest: 570 });
    assert.equal(isCompatible(d, req({ earliest: 600, latest: 630 })), true); // gap 30
    assert.equal(isCompatible(d, req({ earliest: 601, latest: 630 })), false); // gap 31
    assert.equal(isCompatible(d, req({ earliest: 450, latest: 510 })), true); // gap 30 other way
    assert.equal(isCompatible(d, req({ earliest: 400, latest: 509 })), false);
});

test("pickup radius is 1.2 km, or 2.5 km when detour is ok", () => {
    assert.equal(isCompatible(driver(), req({ src: SRC_MID })), false);
    assert.equal(isCompatible(driver(), req({ src: SRC_MID, detourOk: true })), true);
    assert.equal(isCompatible(driver({ detourOk: true }), req({ src: SRC_MID })), true);
    assert.equal(isCompatible(driver({ detourOk: true }), req({ src: SRC_FAR })), false);
});

test("destination must also be close", () => {
    assert.equal(isCompatible(driver(), req({ dst: SRC_FAR })), false);
});

test("excluded requests are not re-matched", () => {
    const d = driver();
    const j = req({ excluded: [d.id] });
    assert.equal(isCompatible(d, j), false);
});

test("blocked users are never matched, from either side", () => {
    const d = driver({ userId: "d" });
    assert.equal(isCompatible(d, req({ userId: "j", blockedUsers: ["d"] })), false);
    assert.equal(isCompatible(driver({ userId: "d", blockedUsers: ["j"] }), req({ userId: "j" })), false);
});

test("capacity: two_wheeler 1, others 3, bounded by seats", () => {
    assert.equal(capacityOf(driver({ mode: "two_wheeler", seats: 3 })), 1);
    assert.equal(capacityOf(driver({ mode: "cab", seats: 3 })), 3);
    assert.equal(capacityOf(driver({ mode: "cab", seats: 2 })), 2);
    assert.equal(capacityOf(driver({ mode: "shared_auto", seats: 6 })), 3);
    assert.equal(capacityOf(driver({ mode: "walk", seats: 0 })), 3);
});

test("two_wheeler takes only one joiner, the closest", () => {
    const d = driver({ mode: "two_wheeler" });
    const near = req({ mode: "two_wheeler", src: SRC_NEAR });
    const closer = req({ mode: "two_wheeler", src: { lat: 21.1712, lng: 72.8315 } });
    const { groups, unmatched } = computeGroups([d, near, closer]);
    assert.equal(groups.length, 1);
    assert.deepEqual(groups[0].joiners.map((j) => j.id), [closer.id]);
    assert.deepEqual(unmatched.map((j) => j.id), [near.id]);
});

test("cab takes at most 3 joiners", () => {
    const d = driver({ seats: 3 });
    const js = [req(), req(), req(), req()];
    const { groups, unmatched } = computeGroups([d, ...js]);
    assert.equal(groups[0].joiners.length, 3);
    assert.equal(unmatched.length, 1);
});

test("a driver with no joiners is waiting", () => {
    const d = driver();
    const far = req({ src: SRC_FAR });
    const { groups, waiting, unmatched } = computeGroups([d, far]);
    assert.equal(groups.length, 0);
    assert.deepEqual(waiting.map((r) => r.id), [d.id]);
    assert.deepEqual(unmatched.map((r) => r.id), [far.id]);
});

test("joiners with clashing gender preferences are not put together", () => {
    const d = driver({ gender: "female" });
    const a = req({ gender: "female", sameGenderOnly: true });
    const b = req({ gender: "male" });
    const { groups, unmatched } = computeGroups([d, a, b]);
    // d is female: a (female-only) fits, b (male) fits d, but a and b can't share.
    assert.equal(groups[0].joiners.length, 1);
    assert.equal(unmatched.length, 1);
});

test("a joiner is only used once across several drivers", () => {
    const d1 = driver();
    const d2 = driver();
    const j = req();
    const { groups, waiting } = computeGroups([d1, d2, j]);
    assert.equal(groups.length, 1);
    assert.equal(waiting.length, 1);
});
