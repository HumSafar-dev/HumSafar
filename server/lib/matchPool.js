// Loads open requests and runs the matching engine on them.
import RideRequest from "../models/RideRequest.js";
import User from "../models/User.js";
import { computeGroups } from "../matching/matching.js";
import { toMatchInput } from "./views.js";
import { todayIST } from "./time.js";
import { activeSuspensionEnd } from "./safetyRules.js";

/**
 * Computes groups for every open request on today or later.
 * Returns the engine result plus a lookup from request id to the database doc.
 * People who blocked each other (either direction) are never put together.
 */
export async function loadMatches() {
    const docs = await RideRequest.find({ status: "open", date: { $gte: todayIST() } })
        .populate("user")
        .sort({ createdAt: 1 });

    // Skip orphans, and people who are suspended right now.
    const live = docs.filter((d) => d.user && !activeSuspensionEnd(d.user));
    const userIds = [...new Set(live.map((d) => String(d.user._id)))];
    const blockers = await User.find({ _id: { $in: userIds }, "blocked.0": { $exists: true } }, "blocked");

    const blockedBy = new Map(); // userId -> ids of users they blocked or were blocked by
    const add = (a, b) => blockedBy.set(a, [...(blockedBy.get(a) || []), b]);
    for (const u of blockers) {
        for (const b of u.blocked) {
            add(String(u._id), String(b));
            add(String(b), String(u._id));
        }
    }

    const byId = new Map(live.map((d) => [String(d._id), d]));
    const inputs = live.map((d) => toMatchInput(d, blockedBy.get(String(d.user._id)) || []));
    return { ...computeGroups(inputs), byId };
}
