import express from "express";
import IdPhoto from "../models/IdPhoto.js";
import { requireProfile } from "../middleware/profile.js";

const router = express.Router();
router.use(requireProfile);

const MAX_BYTES = 1.5 * 1024 * 1024;

// POST /api/verification/id-photo  { image: "data:image/jpeg;base64,..." }
// The web app shrinks the photo before sending, so it stays small.
router.post("/id-photo", async (req, res) => {
    try {
        if (req.me.verificationStatus === "verified") return res.status(409).json({ error: "You are already verified" });

        const match = /^data:(image\/(?:jpeg|png));base64,(.+)$/.exec(req.body.image || "");
        if (!match) return res.status(400).json({ error: "Send a JPEG or PNG image" });
        const data = Buffer.from(match[2], "base64");
        if (data.length > MAX_BYTES) return res.status(400).json({ error: "Image is too large (max 1.5 MB)" });

        await IdPhoto.findOneAndUpdate(
            { user: req.me._id },
            { contentType: match[1], data },
            { upsert: true, setDefaultsOnInsert: true }
        );
        req.me.verificationStatus = "pending";
        await req.me.save();
        res.status(201).json({ verificationStatus: "pending" });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

export default router;
