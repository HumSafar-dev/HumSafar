import express from "express";
import mongoose from "mongoose";
import User from "../models/User.js";
import IdPhoto from "../models/IdPhoto.js";
import { isAdminEmail, requireAdmin } from "../middleware/admin.js";
import { notify } from "../lib/notify.js";
import { cleanReason } from "../lib/verification.js";
import College from "../models/College.js";
import Report from "../models/Report.js";
import RideGroup from "../models/RideGroup.js";
import { OPEN, REPORTER_THANKS, reportView, visibleReportsFilter } from "../lib/reports.js";
import { SUSPENSION_DAYS, activeSuspensionEnd, formatIST } from "../lib/safetyRules.js";
import { liftSuspension, suspendUser } from "../lib/suspension.js";
import { recentAudit, recordAudit } from "../lib/audit.js";
import { collegeView, linkLegacyColleges, suggestedBy } from "../lib/collegeDb.js";

const router = express.Router();
router.use(requireAdmin); // everything below is for admins only

// GET /api/admin/reports/summary -> { open } (for the badge next to the admin link)
// Counts only reports admins are allowed to see (see visibleReportsFilter).
router.get("/reports/summary", async (req, res) => {
    try {
        res.json({ open: await Report.countDocuments({ $and: [await visibleReportsFilter(), OPEN] }) });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/admin/reports -> the reports admins can see: open ones first, newest first inside each group
router.get("/reports", async (req, res) => {
    try {
        const visible = await visibleReportsFilter();
        const populate = (q) => q.populate("reporter", "name email").populate("reported", "name email suspendedUntil");
        const open = await populate(Report.find({ $and: [visible, OPEN] }).sort({ createdAt: -1 }).limit(200));
        const reviewed = await populate(Report.find({ $and: [visible, { status: "reviewed" }] }).sort({ createdAt: -1 }).limit(100));
        const live = [...open, ...reviewed].filter((r) => r.reporter && r.reported); // skip reports whose users are gone

        const stats = new Map(
            (await Report.aggregate([
                { $match: { reported: { $in: live.map((r) => r.reported._id) } } },
                { $group: { _id: "$reported", n: { $sum: 1 }, reporters: { $addToSet: "$reporter" } } },
            ])).map((t) => [String(t._id), t])
        );
        const groups = await RideGroup.find({ _id: { $in: live.map((r) => r.group).filter(Boolean) } }, "status driverRequest")
            .populate("driverRequest", "date earliest latest");
        const rides = new Map(groups.map((g) => [String(g._id), {
            status: g.status, date: g.driverRequest?.date, earliest: g.driverRequest?.earliest, latest: g.driverRequest?.latest,
        }]));

        res.json(live.map((r) => {
            const t = stats.get(String(r.reported._id));
            return reportView(r, { total: t?.n || 1, reporters: t?.reporters.length || 1, ride: rides.get(String(r.group)) });
        }));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PATCH /api/admin/reports/:id { status: "reviewed" | "open" }
// The first time a report is marked reviewed, the person who reported gets a thank-you
// (it never says what was decided, and is not sent again after reopen and re-review).
router.patch("/reports/:id", async (req, res) => {
    try {
        const { status } = req.body;
        if (!["reviewed", "open"].includes(status)) return res.status(400).json({ error: 'Status must be "reviewed" or "open"' });
        const report = mongoose.isValidObjectId(req.params.id) ? await Report.findById(req.params.id) : null;
        if (!report) return res.status(404).json({ error: "Report not found" });

        report.status = status;
        report.reviewedAt = status === "reviewed" ? new Date() : undefined;
        report.reviewedBy = status === "reviewed" ? req.user.uid : "";
        const thank = status === "reviewed" && !report.reporterNotified;
        if (thank) report.reporterNotified = true;
        await report.save();
        if (thank) await notify(report.reporter, "report_reviewed", REPORTER_THANKS, "");
        await recordAudit({ adminUid: req.user.uid, action: status === "reviewed" ? "report_reviewed" : "report_reopened", targetType: "user", targetId: report.reported, note: report.reason });
        res.json({ id: String(report._id), status: report.status, reviewedAt: report.reviewedAt || null });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// POST /api/admin/users/:userId/suspend  -> suspend for SUSPENSION_DAYS (does not extend an active one)
router.post("/users/:userId/suspend", async (req, res) => {
    try {
        const user = await userToAct(req, res);
        if (!user) return;
        const already = activeSuspensionEnd(user);
        if (already) return res.status(409).json({ error: `Already suspended until ${formatIST(already)}.` });
        const until = await suspendUser(user, { by: req.user.uid, reason: "Suspended by an admin after a safety report" });
        await recordAudit({ adminUid: req.user.uid, action: "user_suspended", targetType: "user", targetId: user._id, note: `${SUSPENSION_DAYS} days` });
        res.json({ suspendedUntil: until });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// POST /api/admin/users/:userId/lift-suspension
router.post("/users/:userId/lift-suspension", async (req, res) => {
    try {
        const user = await userToAct(req, res);
        if (!user) return;
        if (!activeSuspensionEnd(user)) return res.status(409).json({ error: "That person isn't suspended." });
        await liftSuspension(user);
        await recordAudit({ adminUid: req.user.uid, action: "suspension_lifted", targetType: "user", targetId: user._id });
        res.json({ suspendedUntil: null });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// The person an admin wants to suspend or un-suspend. Admins can't be suspended here.
async function userToAct(req, res) {
    const user = mongoose.isValidObjectId(req.params.userId) ? await User.findById(req.params.userId) : null;
    if (!user) {
        res.status(404).json({ error: "User not found" });
        return null;
    }
    if (isAdminEmail(user.email)) {
        res.status(400).json({ error: "Admins can't be suspended." });
        return null;
    }
    return user;
}

// GET /api/admin/audit -> the latest admin actions: who did what to whom, newest first
router.get("/audit", async (req, res) => {
    try {
        res.json(await recentAudit(100));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/admin/verifications -> people waiting for approval, oldest first
router.get("/verifications", async (req, res) => {
    const pending = await User.find({ verificationStatus: "pending" }, "name email college collegeRef").populate("collegeRef", "name");
    const photos = await IdPhoto.find({ user: { $in: pending.map((u) => u._id) } }, "user updatedAt");
    const sentAt = new Map(photos.map((p) => [String(p.user), p.updatedAt]));
    res.json(
        pending
            .filter((u) => sentAt.has(String(u._id))) // nothing to review without a photo
            .map((u) => ({ userId: String(u._id), name: u.name, email: u.email, college: u.collegeRef?.name || u.college, sentAt: sentAt.get(String(u._id)) }))
            .sort((a, b) => a.sentAt - b.sentAt)
    );
});

// GET /api/admin/verifications/:userId/photo
router.get("/verifications/:userId/photo", async (req, res) => {
    const photo = mongoose.isValidObjectId(req.params.userId) && (await IdPhoto.findOne({ user: req.params.userId }));
    if (!photo) return res.status(404).json({ error: "No photo" });
    res.set({ "Content-Type": photo.contentType, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" }).send(photo.data);
});

async function pendingPerson(req, res) {
    const user = mongoose.isValidObjectId(req.params.userId) && (await User.findById(req.params.userId));
    if (!user || user.verificationStatus !== "pending") {
        res.status(404).json({ error: "Nobody waiting with that id" });
        return null;
    }
    return user;
}

// POST /api/admin/verifications/:userId/approve
router.post("/verifications/:userId/approve", async (req, res) => {
    try {
        const user = await pendingPerson(req, res);
        if (!user) return;
        user.verificationStatus = "verified";
        user.verificationNote = "";
        await user.save();
        await IdPhoto.deleteOne({ user: user._id }); // no need to keep it
        await notify(user._id, "verification", "You're verified. You can now post and join rides.", "/find-ride");
        await recordAudit({ adminUid: req.user.uid, action: "verification_approved", targetType: "user", targetId: user._id });
        res.json({ ok: true });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// POST /api/admin/verifications/:userId/reject { reason } -> the person sees the reason and can upload again
router.post("/verifications/:userId/reject", async (req, res) => {
    try {
        const reason = cleanReason(req.body.reason);
        const user = await pendingPerson(req, res);
        if (!user) return;
        user.verificationStatus = "rejected";
        user.verificationNote = reason;
        await user.save();
        await IdPhoto.deleteOne({ user: user._id });
        await notify(user._id, "verification", `Your ID photo wasn't accepted: ${reason}. Please upload a new one.`, "/profile#verify");
        await recordAudit({ adminUid: req.user.uid, action: "verification_rejected", targetType: "user", targetId: user._id, note: reason });
        res.json({ ok: true });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// ---- colleges people added that aren't in the list yet ----

async function pendingCollege(req, res) {
    const college = mongoose.isValidObjectId(req.params.id) && (await College.findById(req.params.id));
    if (!college) res.status(404).json({ error: "College not found" });
    return college || null;
}

// GET /api/admin/colleges?status=pending (or approved)
router.get("/colleges", async (req, res) => {
    const status = req.query.status === "approved" ? "approved" : "pending";
    const colleges = await College.find({ status }).sort({ createdAt: 1 }).limit(200);
    const counts = await User.aggregate([{ $match: { collegeRef: { $in: colleges.map((c) => c._id) } } }, { $group: { _id: "$collegeRef", n: { $sum: 1 } } }]);
    const people = new Map(counts.map((c) => [String(c._id), c.n]));
    const out = [];
    for (const c of colleges) {
        const by = await suggestedBy(c);
        out.push({
            ...collegeView(c),
            lat: c.location.coordinates[1],
            lng: c.location.coordinates[0],
            addedBy: by ? { name: by.name, email: by.email } : null,
            people: people.get(String(c._id)) || 0,
        });
    }
    res.json(out);
});

// POST /api/admin/colleges/:id/approve
router.post("/colleges/:id/approve", async (req, res) => {
    const college = await pendingCollege(req, res);
    if (!college) return;
    college.status = "approved";
    await college.save();
    await linkLegacyColleges();
    const by = await suggestedBy(college);
    if (by) await notify(by._id, "college", `${college.name} was added to the college list.`, "/profile");
    await recordAudit({ adminUid: req.user.uid, action: "college_approved", targetType: "college", targetId: college._id, targetLabel: college.name });
    res.json({ ok: true });
});

// POST /api/admin/colleges/:id/merge { intoId } -> moves people to the other college, removes this one
router.post("/colleges/:id/merge", async (req, res) => {
    const from = await pendingCollege(req, res);
    if (!from) return;
    const into = mongoose.isValidObjectId(req.body.intoId) && (await College.findOne({ _id: req.body.intoId, status: "approved" }));
    if (!into) return res.status(400).json({ error: "Pick an approved college to merge into" });
    if (String(into._id) === String(from._id)) return res.status(400).json({ error: "Can't merge a college into itself" });
    const people = await User.find({ collegeRef: from._id }, "_id");
    await User.updateMany({ collegeRef: from._id }, { collegeRef: into._id, college: into.name });
    await College.deleteOne({ _id: from._id });
    const by = await suggestedBy(from);
    const told = new Set([...people.map((p) => String(p._id)), ...(by ? [String(by._id)] : [])]);
    await notify([...told], "college", `${from.name} is already listed as ${into.name}. We've switched you to it.`, "/profile");
    await recordAudit({ adminUid: req.user.uid, action: "college_merged", targetType: "college", targetId: from._id, targetLabel: from.name, note: `into ${into.name}` });
    res.json({ ok: true, moved: people.length });
});

// POST /api/admin/colleges/:id/reject -> removes it and clears it from profiles
router.post("/colleges/:id/reject", async (req, res) => {
    const college = await pendingCollege(req, res);
    if (!college) return;
    const people = await User.find({ collegeRef: college._id }, "_id");
    await User.updateMany({ collegeRef: college._id }, { collegeRef: null, college: "" });
    await College.deleteOne({ _id: college._id });
    const by = await suggestedBy(college);
    const told = new Set([...people.map((p) => String(p._id)), ...(by ? [String(by._id)] : [])]);
    await notify([...told], "college", `We couldn't add "${college.name}". Please pick your college again.`, "/profile");
    await recordAudit({ adminUid: req.user.uid, action: "college_rejected", targetType: "college", targetId: college._id, targetLabel: college.name });
    res.json({ ok: true });
});

export default router;
