import express from "express";
import RideRequest from "../models/RideRequest.js";
import RideGroup from "../models/RideGroup.js";
import { estimateFare } from "../lib/fare.js";
import { todayIST } from "../lib/time.js";

const router = express.Router();

// Public numbers for the landing page. Cached for a minute.
let cache = { at: 0, value: null };

// GET /api/stats
router.get("/", async (req, res) => {
    try {
        if (cache.value && Date.now() - cache.at < 60_000) return res.json(cache.value);

        const activeRequests = await RideRequest.countDocuments({ status: "open", date: { $gte: todayIST() } });
        const groups = await RideGroup.find({ status: { $in: ["confirmed", "completed"] } }, "driverRequest members");

        const drivers = await RideRequest.find({ _id: { $in: groups.map((g) => g.driverRequest) } }, "mode distanceKm");
        const byId = new Map(drivers.map((d) => [String(d._id), d]));

        let savedRupees = 0;
        for (const g of groups) {
            const d = byId.get(String(g.driverRequest));
            if (!d) continue;
            const fare = estimateFare({ mode: d.mode, distanceKm: d.distanceKm || 0, riders: g.members.length });
            savedRupees += fare.savingsPerPerson * g.members.length;
        }

        cache = { at: Date.now(), value: { activeRequests, matchedGroups: groups.length, savedRupees } };
        res.json(cache.value);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

export default router;
