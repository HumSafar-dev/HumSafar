import express from "express";
import mongoose from "mongoose";
import User from "../models/User.js";
import IdPhoto from "../models/IdPhoto.js";
import { requireProfile } from "../middleware/profile.js";
import { isAdminUser } from "../lib/userView.js";
import { notify } from "../lib/notify.js";
import College from "../models/College.js";
import { collegeView, linkLegacyColleges, suggestedBy } from "../lib/collegeDb.js";

const router = express.Router();
router.use(requireProfile, (req, res, next) => {
    if (!isAdminUser(req.me)) return res.status(403).json({ error: "Admins only" });
    next();
});

// GET /api/admin/verifications -> people waiting for approval
router.get("/verifications", async (req, res) => {
    const pending = await User.find({ verificationStatus: "pending" }, "name email college collegeRef createdAt").populate("collegeRef", "name").sort({ updatedAt: 1 });
    res.json(pending.map((u) => ({ userId: String(u._id), name: u.name, email: u.email, college: u.collegeRef?.name || u.college })));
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
    res.json({ ok: true });
});

export default router;
