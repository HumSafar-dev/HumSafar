import express from "express";
import RideRequest from "../models/RideRequest.js";
import { requireProfile } from "../middleware/profile.js";
import { loadMatches } from "../lib/matchPool.js";
import { memberView } from "../lib/views.js";
import { groupFare } from "../lib/fare.js";

const router = express.Router();

// GET /api/matches
// For each of my open requests, says whether there is a possible group,
// someone waiting for riders, or nothing yet. Other people's locations are
// approximate here: exact places are only shared once a group is confirmed.
router.get("/", requireProfile, async (req, res) => {
    try {
        const me = req.me;
        const { groups, waiting, unmatched, byId } = await loadMatches();

        const mine = await RideRequest.find({ user: me._id, status: "open" }).sort({ createdAt: -1 }).limit(50);

        const results = mine.map((request) => {
            const id = String(request._id);
            const group = groups.find((g) => g.driver.id === id || g.joiners.some((j) => j.id === id));

            let state = "unmatched";
            if (group) state = "group";
            else if (waiting.some((w) => w.id === id)) state = "waiting";
            else if (!unmatched.some((u) => u.id === id)) state = "unavailable"; // e.g. date in the past

            const members = group
                ? [group.driver, ...group.joiners].map((m) =>
                      memberView(byId.get(m.id), { exact: m.id === id, viewerId: me._id })
                  )
                : null;
            return {
                request,
                state,
                group: group ? { driverRequestId: group.driver.id, members, fare: groupFare(members) } : null,
            };
        });

        res.json(results);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

export default router;
