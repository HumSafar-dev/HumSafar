// Dates and times in HumSafar are plain strings ("2026-03-02", "09:30") that
// mean Indian Standard Time. These helpers keep that in one place.

const IST_OFFSET = "+05:30";

export function hhmmToMinutes(hhmm) {
    const [h, m] = String(hhmm).split(":").map(Number);
    return h * 60 + m;
}

export function minutesToHhmm(min) {
    const h = String(Math.floor(min / 60)).padStart(2, "0");
    const m = String(min % 60).padStart(2, "0");
    return `${h}:${m}`;
}

// Today's date in IST as "YYYY-MM-DD".
export function todayIST(now = new Date()) {
    return new Date(now.getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
}

// The moment a date + "HH:MM" happens, as a real Date.
export function istDate(date, hhmm) {
    return new Date(`${date}T${hhmm}:00${IST_OFFSET}`);
}

// Has this ride's window started? (date + earliest HH:MM, in IST, against `now`)
export function hasStarted(date, earliest, now = new Date()) {
    const start = istDate(date, earliest).getTime();
    return !Number.isNaN(start) && start <= now.getTime();
}

// Is this ride's window over? (date + latest HH:MM, in IST, against `now`)
export function hasEnded(date, latest, now = new Date()) {
    const end = istDate(date, latest).getTime();
    return !Number.isNaN(end) && end < now.getTime();
}

// 0 (Sunday) to 6 (Saturday) for a "YYYY-MM-DD" date.
export function weekdayOf(date) {
    return new Date(`${date}T12:00:00${IST_OFFSET}`).getUTCDay();
}

export function addDays(date, days) {
    const d = new Date(`${date}T12:00:00${IST_OFFSET}`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
}
