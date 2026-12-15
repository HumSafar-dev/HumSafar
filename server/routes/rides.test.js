import { test } from "node:test";
import assert from "node:assert/strict";
import { validateRide } from "./rides.js";

const ride = (over) => ({
    date: "2026-12-15", earliest: "16:00", latest: "17:00", distanceKm: 5,
    src: { lat: 23, lng: 72 }, dst: { lat: 23.1, lng: 72.1 }, ...over,
});
const at1615IST = new Date("2026-12-15T10:45:00Z");

test("a window that is still open today is accepted, one that is over is not", () => {
    assert.equal(validateRide(ride({}), at1615IST), null);
    assert.equal(validateRide(ride({ earliest: "16:00", latest: "16:10" }), at1615IST), "That time window has already passed today");
    assert.equal(validateRide(ride({ earliest: "16:00", latest: "16:15" }), at1615IST), null); // ends exactly now
});

test("yesterday is refused, tomorrow is fine at any hour", () => {
    assert.equal(validateRide(ride({ date: "2026-12-14" }), at1615IST), "That date has already passed");
    assert.equal(validateRide(ride({ date: "2026-12-16", earliest: "00:10", latest: "00:20" }), at1615IST), null);
});

test("just after midnight IST, the new day counts (00:05 IST on the 16th)", () => {
    const now = new Date("2026-12-15T18:35:00Z");
    assert.equal(validateRide(ride({ date: "2026-12-15", earliest: "23:00", latest: "23:30" }), now), "That date has already passed");
    assert.equal(validateRide(ride({ date: "2026-12-16", earliest: "00:10", latest: "00:30" }), now), null);
    assert.equal(validateRide(ride({ date: "2026-12-16", earliest: "00:00", latest: "00:02" }), now), "That time window has already passed today");
});
