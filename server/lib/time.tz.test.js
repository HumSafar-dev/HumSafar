// The server may run in any timezone (Render is UTC, a laptop is IST).
// These tests run the same time logic in separate Node processes with different TZ
// values and a fixed "now", and expect the exact same answers everywhere.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const timeUrl = new URL("./time.js", import.meta.url).href;
const cwd = fileURLToPath(new URL("..", import.meta.url));

// Everything the server decides from a ride's date + HH:MM, for one fixed "now".
const probe = `
import { hasStarted, todayIST, istDate, addDays, weekdayOf } from ${JSON.stringify(timeUrl)};
const now = new Date(process.argv[1]);
console.log(JSON.stringify({
  today: todayIST(now),
  // [date, earliest] pairs
  started: process.argv.slice(2).map((s) => hasStarted(...s.split("@"), now)),
  startsAtUtc: istDate("2026-12-15", "16:12").toISOString(),
  tomorrow: addDays(todayIST(now), 1),
  weekdayToday: weekdayOf(todayIST(now)),
}));`;

function run(tz, nowIso, pairs) {
    const out = execFileSync(process.execPath, ["--input-type=module", "-e", probe, nowIso, ...pairs], {
        cwd, env: { ...process.env, TZ: tz }, encoding: "utf8",
    });
    return JSON.parse(out);
}

const ZONES = ["UTC", "Asia/Kolkata", "America/Los_Angeles", "Pacific/Auckland"];

function sameEverywhere(nowIso, pairs, expected) {
    for (const tz of ZONES) {
        const got = run(tz, nowIso, pairs);
        assert.deepEqual({ ...got, startsAtUtc: undefined }, { ...expected, startsAtUtc: undefined }, `TZ=${tz}`);
        assert.equal(got.startsAtUtc, "2026-12-15T10:42:00.000Z", `TZ=${tz}`); // 16:12 IST
    }
}

test("a window that just started counts as started (16:15 IST, window 16:12)", () => {
    sameEverywhere("2026-12-15T10:45:00Z", ["2026-12-15@16:12", "2026-12-15@16:20", "2026-12-16@16:12"], {
        today: "2026-12-15", started: [true, false, false], tomorrow: "2026-12-16", weekdayToday: 2,
    });
});

test("exactly at the start is started, one second before is not", () => {
    sameEverywhere("2026-12-15T10:42:00Z", ["2026-12-15@16:12"], {
        today: "2026-12-15", started: [true], tomorrow: "2026-12-16", weekdayToday: 2,
    });
    sameEverywhere("2026-12-15T10:41:59Z", ["2026-12-15@16:12"], {
        today: "2026-12-15", started: [false], tomorrow: "2026-12-16", weekdayToday: 2,
    });
});

test("just before midnight IST (23:55) is still today, and a 00:01 ride tomorrow has not started", () => {
    sameEverywhere("2026-12-15T18:25:00Z", ["2026-12-15@23:50", "2026-12-16@00:01"], {
        today: "2026-12-15", started: [true, false], tomorrow: "2026-12-16", weekdayToday: 2,
    });
});

test("just after midnight IST (00:05) is already the next day", () => {
    sameEverywhere("2026-12-15T18:35:00Z", ["2026-12-16@00:00", "2026-12-15@23:58", "2026-12-16@00:10"], {
        today: "2026-12-16", started: [true, true, false], tomorrow: "2026-12-17", weekdayToday: 3,
    });
});

test("bad input never counts as started", () => {
    sameEverywhere("2026-12-15T10:45:00Z", ["nope@16:12"], {
        today: "2026-12-15", started: [false], tomorrow: "2026-12-16", weekdayToday: 2,
    });
});
