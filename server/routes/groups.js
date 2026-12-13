import express from "express";
import mongoose from "mongoose";
import RideGroup from "../models/RideGroup.js";
import RideRequest from "../models/RideRequest.js";
import { requireProfile, requireVerified } from "../middleware/profile.js";
import { loadMatches } from "../lib/matchPool.js";
import { groupView } from "../lib/groupView.js";
import { notify } from "../lib/notify.js";
import { populateGroup, confirmIfReady, removeMember, expireStaleProposals } from "../lib/groupActions.js";

const router = express.Router();
router.use(requireProfile);

// Loads a group the signed-in user belongs to (plain ids, for changing it),
// or sends a 404.
async function loadMyGroup(req, res) {
    const group = mongoose.isValidObjectId(req.params.id)
        ? await RideGroup.findOne({ _id: req.params.id, "members.user": req.me._id })
        : null;
    if (!group) res.status(404).json({ error: "Group not found" });
    return group;
}

// The group with people and requests filled in, as the API shows it.
async function viewOf(groupId, me) {
    return groupView(await populateGroup(RideGroup.findById(groupId)), me);
}

// POST /api/groups/propose  { requestId }
// Turns the match found for one of my requests into a proposal. Everyone else
// in the group gets a notification and must accept.
router.post("/propose", requireVerified, async (req, res) => {
    try {
        await expireStaleProposals();
        const requestId = String(req.body.requestId);
        const { groups, byId } = await loadMatches();
        const found = groups.find((g) => g.driver.id === requestId || g.joiners.some((j) => j.id === requestId));
        if (!found || String(byId.get(requestId).user._id) !== String(req.me._id)) {
            return res.status(404).json({ error: "No match available for that request" });
        }

        const requests = [found.driver, ...found.joiners].map((m) => byId.get(m.id));
        const group = await RideGroup.create({
            driverRequest: found.driver.id,
            proposedBy: req.me._id,
            members: requests.map((r) => ({
                user: r.user._id,
                request: r._id,
                status: String(r.user._id) === String(req.me._id) ? "accepted" : "pending",
            })),
        });
        await RideRequest.updateMany({ _id: { $in: requests.map((r) => r._id) } }, { status: "proposed" });

        const others = requests.filter((r) => String(r.user._id) !== String(req.me._id));
        await notify(others.map((r) => r.user._id), "proposal", `${req.me.name.split(" ")[0]} proposed a ride group with you.`, `/groups/${group._id}`);

        res.status(201).json(await viewOf(group._id, req.me));
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// GET /api/groups  -> my groups that are still alive or finished
router.get("/", async (req, res) => {
    try {
        await expireStaleProposals();
        const groups = await populateGroup(
            RideGroup.find({ "members.user": req.me._id, status: { $ne: "cancelled" } }).sort({ createdAt: -1 })
        );
        res.json(groups.map((g) => groupView(g, req.me)));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.get("/:id", async (req, res) => {
    try {
        const group = await loadMyGroup(req, res);
        if (group) res.json(await viewOf(group._id, req.me));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post("/:id/accept", requireVerified, async (req, res) => {
    try {
        const group = await loadMyGroup(req, res);
        if (!group) return;
        if (group.status !== "proposed") return res.status(409).json({ error: "This proposal is no longer open" });

        group.members.find((m) => String(m.user) === String(req.me._id)).status = "accepted";
        await group.save();
        await confirmIfReady(group);
        res.json(await viewOf(group._id, req.me));
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// Decline a proposal, or leave a confirmed ride that hasn't happened yet.
router.post("/:id/decline", async (req, res) => {
    try {
        const group = await loadMyGroup(req, res);
        if (!group) return;
        if (!["proposed", "confirmed"].includes(group.status)) {
            return res.status(409).json({ error: "This group is already finished" });
        }
        await removeMember(group, req.me._id, { leaving: group.status === "confirmed" });
        res.json({ ok: true });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

export default router;
