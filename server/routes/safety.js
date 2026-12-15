import express from "express";
import mongoose from "mongoose";
import User from "../models/User.js";
import Report from "../models/Report.js";
import RideGroup from "../models/RideGroup.js";
import { requireProfile } from "../middleware/profile.js";
import { removeMember } from "../lib/groupActions.js";
import { DUPLICATE_REPORT_MESSAGE, OPEN, adminAlertText, adminUserIds, distinctReporterCount } from "../lib/reports.js";
import { isReportVisible } from "../lib/safetyRules.js";
import { maybeAutoSuspend } from "../lib/suspension.js";
import { notify } from "../lib/notify.js";
import { rateLimit } from "../lib/rateLimit.js";

const router = express.Router();
router.use(requireProfile);

async function findOther(req, res) {
    const id = req.body.userId || req.params.userId;
    const other = mongoose.isValidObjectId(id) ? await User.findById(id) : null;
    if (!other || String(other._id) === String(req.me._id)) {
        res.status(404).json({ error: "User not found" });
        return null;
    }
    return other;
}

// POST /api/safety/report { userId, reason, details?, groupId? }
// One open report per person you are reporting; a new one is possible once an admin has reviewed it.
router.post("/report", rateLimit({ max: 10, windowMs: 60 * 60 * 1000 }), async (req, res) => {
    try {
        const other = await findOther(req, res);
        if (!other) return;

        let group;
        if (req.body.groupId) {
            const shared = mongoose.isValidObjectId(req.body.groupId)
                ? await RideGroup.exists({ _id: req.body.groupId, "members.user": { $all: [req.me._id, other._id] } })
                : null;
            if (!shared) return res.status(400).json({ error: "That ride group doesn't include both of you." });
            group = req.body.groupId;
        }

        if (await Report.exists({ reporter: req.me._id, reported: other._id, ...OPEN })) {
            return res.status(409).json({ error: DUPLICATE_REPORT_MESSAGE });
        }

        const report = await Report.create({
            reporter: req.me._id,
            reported: other._id,
            group,
            reason: req.body.reason,
            details: req.body.details || "",
        });

        // Tell every admin, but only about reports they can see (never fails the report itself).
        const reporters = await distinctReporterCount(other._id);
        if (isReportVisible(report.reason, reporters)) {
            const admins = await adminUserIds().catch(() => []);
            if (admins.length) await notify(admins, "report", adminAlertText(req.me.name, other.name, report.reason, reporters), "/admin#reports");
        }

        // Enough different people reporting the same person in a short time suspends them for a while.
        await maybeAutoSuspend(other).catch((err) => console.error("auto-suspend failed:", err.message));

        res.status(201).json({ id: report._id });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// POST /api/safety/block { userId }
// You will never be matched or chat with them again. If you share an upcoming
// ride with them, you are taken out of it.
router.post("/block", rateLimit({ max: 30, windowMs: 60 * 60 * 1000 }), async (req, res) => {
    try {
        const other = await findOther(req, res);
        if (!other) return;
        await User.updateOne({ _id: req.me._id }, { $addToSet: { blocked: other._id } });

        const shared = await RideGroup.find({
            status: { $in: ["proposed", "confirmed"] },
            "members.user": { $all: [req.me._id, other._id] },
        });
        for (const group of shared) {
            await removeMember(group, req.me._id, { leaving: group.status === "confirmed" });
        }
        res.json({ ok: true });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

router.delete("/block/:userId", async (req, res) => {
    try {
        await User.updateOne({ _id: req.me._id }, { $pull: { blocked: req.params.userId } });
        res.json({ ok: true });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

router.get("/blocked", async (req, res) => {
    const me = await User.findById(req.me._id).populate("blocked", "name");
    res.json(me.blocked.map((u) => ({ userId: String(u._id), name: u.name })));
});

export default router;
