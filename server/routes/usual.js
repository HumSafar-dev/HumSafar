import express from "express";
import mongoose from "mongoose";
import UsualRide from "../models/UsualRide.js";
import { requireProfile } from "../middleware/profile.js";

const router = express.Router();
router.use(requireProfile);

// GET /api/usual -> my recurring rides
router.get("/", async (req, res) => {
    res.json(await UsualRide.find({ user: req.me._id, active: true }).sort({ createdAt: -1 }).limit(50));
});

// DELETE /api/usual/:id -> stop a recurring ride (already posted days stay)
router.delete("/:id", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "Not found" });
    const stopped = await UsualRide.findOneAndUpdate({ _id: req.params.id, user: req.me._id }, { active: false });
    if (!stopped) return res.status(404).json({ error: "Not found" });
    res.json({ ok: true });
});

export default router;
