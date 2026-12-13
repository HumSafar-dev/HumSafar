import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, hhmmToMinutes, istDate, todayIST, weekdayOf } from "./time.js";

test("todayIST rolls over at 18:30 UTC", () => {
    assert.equal(todayIST(new Date("2026-03-02T18:29:00Z")), "2026-03-02");
    assert.equal(todayIST(new Date("2026-03-02T18:31:00Z")), "2026-03-03");
});

test("weekday and date arithmetic", () => {
    assert.equal(weekdayOf("2026-03-02"), 1); // Monday
    assert.equal(weekdayOf("2026-03-01"), 0); // Sunday
    assert.equal(addDays("2026-02-28", 1), "2026-03-01");
});

test("times", () => {
    assert.equal(hhmmToMinutes("09:30"), 570);
    assert.equal(istDate("2026-03-02", "09:30").toISOString(), "2026-03-02T04:00:00.000Z");
});
