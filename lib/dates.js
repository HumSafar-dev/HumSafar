// Ride dates are plain "YYYY-MM-DD" strings that mean Indian Standard Time, and
// times are "HH:MM" in IST. They go from the form to the database to the card
// as the same string. Nothing here reads the browser's own timezone.
// (The server's copy of the same rules is server/lib/time.js.)

const IST_MS = (5 * 60 + 30) * 60 * 1000;

// "Now" as IST wall-clock parts, read with the UTC getters so the device zone never matters.
function istParts(now) {
  const d = new Date(now.getTime() + IST_MS);
  return { date: d.toISOString().slice(0, 10), minutes: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

export function todayIST(now = new Date()) {
  return istParts(now).date;
}

export function addDays(ymd, days) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

function toMinutes(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

// The date the form starts on: today (IST), unless there is no time left today.
export function defaultRideDate(now = new Date()) {
  const { date, minutes } = istParts(now);
  return minutes >= 23 * 60 + 59 ? addDays(date, 1) : date;
}

// If the person never touched the date and the time window they chose has
// already passed today, the date moves to tomorrow. Otherwise it is kept as is.
export function dateForWindow(date, latest, now = new Date()) {
  const today = istParts(now);
  if (date === today.date && latest && toMinutes(latest) < today.minutes) return addDays(date, 1);
  return date;
}

// "2026-12-15" -> "Tue, 15 Dec". Built from the string itself, not from a local Date.
export function formatDate(ymd) {
  const [y, m, d] = String(ymd).split("-").map(Number);
  if (!y || !m || !d) return "";
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString("en-IN", {
    weekday: "short", day: "numeric", month: "short", timeZone: "UTC",
  });
}

// A moment as India time, e.g. "22 Dec 2026, 4:41 pm IST" (for suspension end dates).
export function formatIST(when) {
  const text = new Date(when).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true,
  });
  return `${text} IST`;
}
