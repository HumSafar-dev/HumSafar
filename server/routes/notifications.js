import express from "express";
import Notification from "../models/Notification.js";
import { requireProfile } from "../middleware/profile.js";

const router = express.Router();
router.use(requireProfile);

// GET /api/notifications -> latest 50, plus how many are unread
router.get("/", async (req, res) => {
    const [items, unread] = await Promise.all([
        Notification.find({ user: req.me._id }).sort({ createdAt: -1 }).limit(50),
        Notification.countDocuments({ user: req.me._id, read: false }),
    ]);
    res.json({ unread, items });
});

// POST /api/notifications/read -> mark everything read
router.post("/read", async (req, res) => {
    await Notification.updateMany({ user: req.me._id, read: false }, { read: true });
    res.json({ ok: true });
});

// DELETE /api/notifications -> clear all of mine (never anyone else's)
router.delete("/", async (req, res) => {
    const result = await Notification.deleteMany({ user: req.me._id });
    res.json({ ok: true, cleared: result.deletedCount });
});

export default router;
