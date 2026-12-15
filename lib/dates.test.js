// Run with: npm test   (from the project root)
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { addDays, dateForWindow, defaultRideDate, formatDate, todayIST } from "./dates.js";
import { todayIST as serverToday, weekdayOf } from "../server/lib/time.js";

const at = (iso) => new Date(iso);

test("the form starts on today in IST, not tomorrow", () => {
  assert.equal(defaultRideDate(at("2026-12-15T10:45:00Z")), "2026-12-15"); // 16:15 IST
  assert.equal(defaultRideDate(at("2026-12-15T00:00:00Z")), "2026-12-15"); // 05:30 IST
});

test("around midnight IST", () => {
  assert.equal(defaultRideDate(at("2026-12-15T18:25:00Z")), "2026-12-15"); // 23:55 IST, still today
  assert.equal(defaultRideDate(at("2026-12-15T18:29:00Z")), "2026-12-16"); // 23:59 IST, nothing left of today
  assert.equal(defaultRideDate(at("2026-12-15T18:35:00Z")), "2026-12-16"); // 00:05 IST on the 16th
});

test("the date moves to tomorrow only when the chosen window has passed today", () => {
  const now = at("2026-12-15T10:45:00Z"); // 16:15 IST
  assert.equal(dateForWindow("2026-12-15", "16:10", now), "2026-12-16");
  assert.equal(dateForWindow("2026-12-15", "17:00", now), "2026-12-15");
  assert.equal(dateForWindow("2026-12-15", "16:15", now), "2026-12-15");
  assert.equal(dateForWindow("2026-12-15", "", now), "2026-12-15");
  assert.equal(dateForWindow("2026-12-20", "08:00", now), "2026-12-20"); // other days are left alone
});

test("month and year ends", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
});

test("browser and server agree on today for every half hour of two days", () => {
  for (let t = at("2026-12-14T00:00:00Z").getTime(); t < at("2026-12-16T00:00:00Z").getTime(); t += 30 * 60 * 1000) {
    assert.equal(todayIST(new Date(t)), serverToday(new Date(t)));
  }
});

test("formatDate shows the day of the string it is given", () => {
  assert.equal(formatDate("2026-12-15"), "Tue, 15 Dec");
  assert.equal(formatDate("2026-12-16"), "Wed, 16 Dec");
  assert.equal(formatDate(""), "");
});

// Same code in separate processes with different device timezones.
// What the form would send and what the card would show must be one and the same date.
const probe = `
import { defaultRideDate, formatDate } from ${JSON.stringify(new URL("./dates.js", import.meta.url).href)};
const sent = defaultRideDate(new Date(process.argv[1]));
console.log(JSON.stringify({ sent, shown: formatDate(sent) }));`;

test("the date shown matches the date sent, in any device timezone", () => {
  const cases = [
    ["2026-12-15T10:45:00Z", "2026-12-15", "Tue, 15 Dec"], // afternoon
    ["2026-12-15T18:25:00Z", "2026-12-15", "Tue, 15 Dec"], // 23:55 IST
    ["2026-12-15T18:35:00Z", "2026-12-16", "Wed, 16 Dec"], // 00:05 IST next day
  ];
  for (const tz of ["UTC", "Asia/Kolkata", "America/Los_Angeles", "Pacific/Auckland"]) {
    for (const [now, sent, shown] of cases) {
      const out = JSON.parse(execFileSync(process.execPath, ["--input-type=module", "-e", probe, now], {
        env: { ...process.env, TZ: tz }, encoding: "utf8",
      }));
      assert.deepEqual(out, { sent, shown }, `TZ=${tz} now=${now}`);
      // and the label's weekday is the real weekday of the sent date
      assert.ok(shown.startsWith(["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][weekdayOf(sent)]));
    }
  }
});
