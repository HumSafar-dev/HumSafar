import { test } from "node:test";
import assert from "node:assert/strict";
import { estimateFare, groupFare, upiLink } from "./fare.js";

test("cab fare is split evenly and rounded up", () => {
    const f = estimateFare({ mode: "cab", distanceKm: 10, riders: 3 });
    assert.equal(f.total, 180);
    assert.equal(f.perPerson, 60);
    assert.equal(f.savingsPerPerson, 120);
});

test("uneven splits round up so the driver is not short", () => {
    const f = estimateFare({ mode: "cab", distanceKm: 7, riders: 3 }); // 126 / 3
    assert.equal(f.perPerson, 42);
    assert.equal(estimateFare({ mode: "cab", distanceKm: 7.1, riders: 4 }).perPerson, 32); // 128 / 4
});

test("walking is free", () => {
    assert.equal(estimateFare({ mode: "walk", distanceKm: 3, riders: 2 }).total, 0);
});

test("groupFare uses the driver's trip and counts everyone", () => {
    const f = groupFare([
        { role: "joining", mode: "cab", distanceKm: 99 },
        { role: "offering", mode: "cab", distanceKm: 10 },
    ]);
    assert.equal(f.total, 180);
    assert.equal(f.riders, 2);
    assert.equal(f.perPerson, 90);
});

test("UPI link carries amount and payee", () => {
    const link = upiLink({ vpa: "amit@ybl", name: "Amit Shah", amount: 60 });
    assert.match(link, /^upi:\/\/pay\?/);
    assert.match(link, /pa=amit%40ybl/);
    assert.match(link, /am=60/);
    assert.match(link, /pn=Amit%20Shah/);
});
