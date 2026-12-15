// Background chores, run every few minutes while the server is up:
//  - post tomorrow's (and today's) requests for usual rides
//  - tell people once when a possible group appears for their request
//  - expire proposals nobody answered
//  - close rides nobody marked as done
import RideRequest from "../models/RideRequest.js";
import RideGroup from "../models/RideGroup.js";
import UsualRide from "../models/UsualRide.js";
import { loadMatches } from "../lib/matchPool.js";
import { expireStaleProposals, finishGroup } from "../lib/groupActions.js";
import { notify } from "../lib/notify.js";
import User from "../models/User.js";
import { addDays, istDate, todayIST, weekdayOf } from "../lib/time.js";

const AUTO_COMPLETE_AFTER_HOURS = 6;

// Creates the real request for each usual ride that falls on today or tomorrow.
export async function postUsualRides(now = new Date()) {
    const today = todayIST(now);
    const templates = await UsualRide.find({ active: true });
    const suspended = new Set((await User.find({ suspendedUntil: { $gt: now } }, "_id")).map((u) => String(u._id)));
    let posted = 0;

    for (const t of templates) {
        if (suspended.has(String(t.user))) continue; // nothing is posted while suspended
        for (const date of [today, addDays(today, 1)]) {
            if (!t.days.includes(weekdayOf(date))) continue;
            if (istDate(date, t.latest) < now) continue; // too late for today
            if (await RideRequest.exists({ usualRide: t._id, date })) continue;

            try {
                await RideRequest.create({
                    user: t.user, usualRide: t._id, date,
                    role: t.role, mode: t.mode, seats: t.seats,
                    sameGenderOnly: t.sameGenderOnly, detourOk: t.detourOk,
                    src: t.src, dst: t.dst, earliest: t.earliest, latest: t.latest, distanceKm: t.distanceKm,
                });
                posted += 1;
                await notify(t.user, "usual_ride", `Your usual ride on ${date} at ${t.earliest} is posted.`, "/my-rides");
            } catch (err) {
                if (err.code !== 11000) throw err; // 11000 = already posted by another run
            }
        }
    }
    return posted;
}

// One notification per request, the first time a possible group shows up.
export async function notifyNewMatches() {
    const { groups, byId } = await loadMatches();
    let sent = 0;
    for (const g of groups) {
        for (const m of [g.driver, ...g.joiners]) {
            const doc = byId.get(m.id);
            if (doc.matchNotified) continue;
            doc.matchNotified = true;
            await doc.save();
            await notify(doc.user._id, "match", `Possible group for your ${doc.earliest} ride on ${doc.date}. Take a look!`, "/find-ride");
            sent += 1;
        }
    }
    return sent;
}

// Rides nobody closed: finish them some hours after the window ended.
export async function closeOldRides(now = new Date()) {
    const groups = await RideGroup.find({ status: "confirmed" });
    for (const g of groups) {
        const r = await RideRequest.findById(g.driverRequest);
        if (!r) continue;
        const ended = istDate(r.date, r.latest).getTime() + AUTO_COMPLETE_AFTER_HOURS * 3600 * 1000;
        if (ended < now.getTime()) {
            await finishGroup(g);
        }
    }
}

export async function runMaintenance() {
    try {
        await postUsualRides();
        await expireStaleProposals();
        await notifyNewMatches();
        await closeOldRides();
    } catch (err) {
        console.error("maintenance failed:", err.message);
    }
}

export function startMaintenance(everyMinutes = 10) {
    runMaintenance();
    return setInterval(runMaintenance, everyMinutes * 60 * 1000);
}
