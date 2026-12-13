import express from 'express';
import User from "../models/User.js";
import RideRequest from "../models/RideRequest.js";

const router = express.Router();

// Create a ride request
router.post("/", async (req, res) => {
    try {
        // console.log("BODY:", req.body);
        const me = await User.findOne({ firebaseUid: req.user.uid });
        if (!me) {
            return res.status(400).json({ error: "Create your profile first" });
        }

        const {
            role, mode, seats, sameGenderOnly, detourOk, src, dst, date, earliest, latest, distanceKm, 
        } = req.body;

        const ride = await RideRequest.create({
            user: me._id,
            role, mode,
            seats: role === "offering" ? seats || 1 : 0,
            sameGenderOnly, detourOk,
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

        const rides = await RideRequest.find({ user: me._id }).sort({ createdAt: -1 });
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