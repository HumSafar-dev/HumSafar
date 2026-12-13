import express from "express";
import mongoose from "mongoose";
import User from "../models/User.js";
import IdPhoto from "../models/IdPhoto.js";
import { requireProfile } from "../middleware/profile.js";
import { isAdminUser } from "../lib/userView.js";
import { notify } from "../lib/notify.js";

const router = express.Router();
router.use(requireProfile, (req, res, next) => {
    if (!isAdminUser(req.me)) return res.status(403).json({ error: "Admins only" });
    next();
});

// GET /api/admin/verifications -> people waiting for approval
router.get("/verifications", async (req, res) => {
    const pending = await User.find({ verificationStatus: "pending" }, "name email college createdAt").sort({ updatedAt: 1 });
    res.json(pending.map((u) => ({ userId: String(u._id), name: u.name, email: u.email, college: u.college })));
});

// GET /api/admin/verifications/:userId/photo
router.get("/verifications/:userId/photo", async (req, res) => {
    const photo = mongoose.isValidObjectId(req.params.userId) && (await IdPhoto.findOne({ user: req.params.userId }));
    if (!photo) return res.status(404).json({ error: "No photo" });
    res.set("Content-Type", photo.contentType).set("Cache-Control", "no-store").send(photo.data);
});

// POST /api/admin/verifications/:userId/approve | reject
for (const [action, status, message] of [
    ["approve", "verified", "You're verified. You can now propose and accept rides."],
    ["reject", "unverified", "We couldn't verify your ID photo. Please upload a clearer one."],
]) {
    router.post(`/verifications/:userId/${action}`, async (req, res) => {
        try {
            const user = mongoose.isValidObjectId(req.params.userId) && (await User.findById(req.params.userId));
            if (!user || user.verificationStatus !== "pending") return res.status(404).json({ error: "Nobody waiting with that id" });
            user.verificationStatus = status;
            await user.save();
            await IdPhoto.deleteOne({ user: user._id }); // no need to keep it
            await notify(user._id, "verification", message, "/profile");
            res.json({ ok: true });
        } catch (err) {
            res.status(400).json({ error: err.message });
        }
    });
}

export default router;
