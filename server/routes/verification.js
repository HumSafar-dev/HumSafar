import express from "express";
import IdPhoto from "../models/IdPhoto.js";
import { requireProfile } from "../middleware/profile.js";
import { parseIdPhoto } from "../lib/verification.js";
import { rateLimit } from "../lib/rateLimit.js";

const router = express.Router();
router.use(requireProfile);

// POST /api/verification/id-photo  { image: "data:image/jpeg;base64,..." }
// Allowed when not verified yet, after a rejection, or to replace a photo that is still waiting.
router.post("/id-photo", rateLimit({ max: 10, windowMs: 60 * 60 * 1000 }), async (req, res) => {
    try {
        if (req.me.verificationStatus === "verified") return res.status(409).json({ error: "You are already verified" });
        const { contentType, data } = parseIdPhoto(req.body.image);

        await IdPhoto.findOneAndUpdate({ user: req.me._id }, { contentType, data }, { upsert: true, setDefaultsOnInsert: true });
        req.me.verificationStatus = "pending";
        req.me.verificationNote = "";
        await req.me.save();
        res.status(201).json({ verificationStatus: "pending" });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// GET /api/verification/id-photo -> my own photo, while it waits for review.
// Needs my sign-in token, so there is no public link to it. Admins see photos
// through /api/admin/verifications/:userId/photo.
router.get("/id-photo", async (req, res) => {
    const photo = await IdPhoto.findOne({ user: req.me._id });
    if (!photo) return res.status(404).json({ error: "No photo" });
    res.set({ "Content-Type": photo.contentType, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" }).send(photo.data);
});

export default router;
