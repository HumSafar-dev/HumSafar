import express from 'express';
import User from "../models/User.js";
import RideRequest from "../models/RideRequest.js";
import UsualRide from "../models/UsualRide.js";
import { requireNotSuspended, requireProfile, requireVerified } from "../middleware/profile.js";
import { hasEnded, hhmmToMinutes, todayIST } from "../lib/time.js";
import { rateLimit } from "../lib/rateLimit.js";

const router = express.Router();

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

export function validateRide(b, now = new Date()) {
    if (!HHMM.test(b.earliest || "") || !HHMM.test(b.latest || "")) return "Times must look like 09:30";
    if (hhmmToMinutes(b.latest) < hhmmToMinutes(b.earliest)) return "Latest time can't be before earliest time";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date || "")) return "Date must look like 2026-03-02";
    if (b.date < todayIST(now)) return "That date has already passed";
    if (hasEnded(b.date, b.latest, now)) return "That time window has already passed today";
    if (!(Number.isFinite(b.distanceKm) && b.distanceKm >= 0 && b.distanceKm <= 300)) return "Distance looks wrong";
    for (const p of [b.src, b.dst]) {
        if (!p || typeof p.lat !== "number" || typeof p.lng !== "number") return "Pickup and drop-off need coordinates";
    }
    return null;
}

// Create a ride request
router.post("/", requireProfile, requireVerified, requireNotSuspended, rateLimit({ max: 20, windowMs: 60 * 60 * 1000 }), async (req, res) => {
    try {
        // console.log("BODY:", req.body);
        const me = await User.findOne({ firebaseUid: req.user.uid });
        if (!me) {
            return res.status(400).json({ error: "Create your profile first" });
        }

        const {
            role, mode, seats, sameGenderOnly, detourOk, src, dst, date, earliest, latest, distanceKm, 
        } = req.body;

        const problem = validateRide(req.body);
        if (problem) return res.status(400).json({ error: problem });

        const point = (p) => ({ label: p?.label, location: { type: "Point", coordinates: [p?.lng, p?.lat] } });

        // "Repeat on these days": remember it as a usual ride; a job posts the future days.
        let usualRide;
        const days = Array.isArray(req.body.repeatDays) ? req.body.repeatDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6) : [];
        if (days.length) {
            usualRide = await UsualRide.create({
                user: me._id, role, mode, seats: role === "offering" ? seats || 1 : 0,
                sameGenderOnly: !!sameGenderOnly, detourOk: !!detourOk,
                src: point(src), dst: point(dst),
                earliest, latest, distanceKm, days: [...new Set(days)],
            });
        }

        const ride = await RideRequest.create({
            user: me._id,
            usualRide: usualRide?._id,
            role, mode,
            seats: role === "offering" ? seats || 1 : 0,
            sameGenderOnly: !!sameGenderOnly, detourOk: !!detourOk,
            src: { 
                label: src?.label, 
                location: { type: "Point", coordinates: [src?.lng, src?.lat] },
            },
            dst: {
                label: dst?.label,
                location: { type: "Point", coordinates: [dst?.lng, dst?.lat] },
            },
            date, earliest, latest, distanceKm,
        });

        res.status(201).json(ride);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

//List my requests, newest first
router.get("/mine", async (req, res) => {
    try {
        const me = await User.findOne({ firebaseUid: req.user.uid });
        if (!me) return res.json([]);

        const rides = await RideRequest.find({ user: me._id }).sort({ createdAt: -1 }).limit(100);
        res.json(rides);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Cancel one of my requests
router.patch("/:id/cancel", async (req, res) => {
    try {
        const me = await User.findOne({ firebaseUid: req.user.uid });
        if (!me) return res.status(404).json({ error: "User not found" });

        const ride = await RideRequest.findOneAndUpdate(
            { _id: req.params.id, user: me._id, status: "open" },
            { status: "cancelled" },
            { new: true }
        );
        if (!ride) {
            return res.status(404).json({ error: "Open request not found" });
        }
        res.json(ride);    
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

export default router;