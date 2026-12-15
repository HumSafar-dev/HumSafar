import express from "express";
import mongoose from "mongoose";
import RideGroup from "../models/RideGroup.js";
import RideRequest from "../models/RideRequest.js";
import { requireNotSuspended, requireProfile, requireVerified } from "../middleware/profile.js";
import { rateLimit } from "../lib/rateLimit.js";
import { loadMatches } from "../lib/matchPool.js";
import { groupView } from "../lib/groupView.js";
import { notify } from "../lib/notify.js";
import ChatMessage from "../models/ChatMessage.js";
import User from "../models/User.js";
import Rating from "../models/Rating.js";
import { postMessage } from "../lib/chat.js";
import { messageView } from "../lib/chat.js";
import { hasStarted } from "../lib/time.js";
import { populateGroup, finishGroup, confirmIfReady, removeMember, expireStaleProposals } from "../lib/groupActions.js";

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
    const view = groupView(await populateGroup(RideGroup.findById(groupId)), me);
    if (view.status === "completed") {
        view.ratedByMe = (await Rating.find({ group: groupId, from: me._id }).distinct("to")).map(String);
    }
    return view;
}

// POST /api/groups/propose  { requestId }
// Turns the match found for one of my requests into a proposal. Everyone else
// in the group gets a notification and must accept.
router.post("/propose", requireVerified, requireNotSuspended, rateLimit({ max: 30, windowMs: 60 * 60 * 1000 }), async (req, res) => {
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
            RideGroup.find({ "members.user": req.me._id, status: { $ne: "cancelled" } }).sort({ createdAt: -1 }).limit(100)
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

router.post("/:id/accept", requireVerified, requireNotSuspended, async (req, res) => {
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

// GET /api/groups/:id/messages  -> chat history (messages from people I blocked are hidden)
router.get("/:id/messages", async (req, res) => {
    try {
        const group = await loadMyGroup(req, res);
        if (!group) return;
        const people = await User.find({ _id: { $in: group.members.map((m) => m.user) } }, "name");
        const names = new Map(people.map((u) => [String(u._id), u.name]));
        const blocked = new Set(req.me.blocked.map(String));

        const messages = await ChatMessage.find({ group: group._id }).sort({ createdAt: 1 }).limit(300);
        res.json({
            open: group.status === "confirmed",
            messages: messages
                .filter((m) => !blocked.has(String(m.sender)))
                .map((m) => messageView(m, names.get(String(m.sender)))),
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/groups/:id/complete
// Anyone in the group can mark the ride as done once it has started.
// This closes the chat and opens ratings.
router.post("/:id/complete", async (req, res) => {
    try {
        const group = await loadMyGroup(req, res);
        if (!group) return;
        if (group.status !== "confirmed") return res.status(409).json({ error: "Only a confirmed ride can be completed" });

        const driverRequest = await RideRequest.findById(group.driverRequest);
        if (!hasStarted(driverRequest.date, driverRequest.earliest)) {
            return res.status(409).json({ error: `The ride hasn't started yet. It starts on ${driverRequest.date} at ${driverRequest.earliest} (IST).` });
        }
        await finishGroup(group);
        res.json(await viewOf(group._id, req.me));
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// POST /api/groups/:id/rate { userId, stars, comment? }  (after the ride)
router.post("/:id/rate", async (req, res) => {
    try {
        const group = await loadMyGroup(req, res);
        if (!group) return;
        if (group.status !== "completed") return res.status(409).json({ error: "You can rate once the ride is done" });

        const { userId, stars, comment } = req.body;
        const target = group.members.find((m) => String(m.user) === String(userId));
        if (!target || String(userId) === String(req.me._id)) {
            return res.status(400).json({ error: "You can only rate the other people in your group" });
        }
        if (!Number.isInteger(stars) || stars < 1 || stars > 5) return res.status(400).json({ error: "Stars must be 1 to 5" });

        const key = { group: group._id, from: req.me._id, to: userId };
        if (await Rating.exists(key)) return res.status(409).json({ error: "You already rated this person" });
        try {
            await Rating.create({ ...key, stars, comment: comment || "" });
        } catch (err) {
            if (err.code === 11000) return res.status(409).json({ error: "You already rated this person" });
            throw err;
        }
        // Keep a running average on the person's profile.
        const rated = await User.findById(userId);
        rated.ratingAvg = (rated.ratingAvg * rated.ratingCount + stars) / (rated.ratingCount + 1);
        rated.ratingCount += 1;
        await rated.save();

        res.status(201).json({ ok: true });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// POST /api/groups/:id/sos { lat, lng }
// Tells the group (in the chat and by notification) where the sender is.
router.post("/:id/sos", rateLimit({ max: 10, windowMs: 60 * 60 * 1000 }), async (req, res) => {
    try {
        const group = await loadMyGroup(req, res);
        if (!group) return;
        if (group.status !== "confirmed") return res.status(409).json({ error: "SOS works during a confirmed ride" });

        const { lat, lng } = req.body;
        if (typeof lat !== "number" || typeof lng !== "number") return res.status(400).json({ error: "Location is needed" });

        const link = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`;
        await postMessage(group, req.me, `SOS from ${req.me.name}. My location: ${link}`, "sos");
        await notify(
            group.members.filter((m) => String(m.user) !== String(req.me._id)).map((m) => m.user),
            "sos",
            `${req.me.name} pressed SOS in your ride group.`,
            `/groups/${group._id}`
        );
        res.json({ ok: true });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// POST /api/groups/:id/pay  -> "I paid my share" (riders only)
router.post("/:id/pay", async (req, res) => {
    try {
        const group = await loadMyGroup(req, res);
        if (!group) return;
        if (!["confirmed", "completed"].includes(group.status)) return res.status(409).json({ error: "Nothing to pay yet" });
        const mine = group.members.find((m) => String(m.user) === String(req.me._id));
        if (String(mine.request) === String(group.driverRequest)) return res.status(400).json({ error: "You're the driver. You get paid." });
        if (mine.payment === "unpaid") {
            mine.payment = "marked";
            await group.save();
            const driver = group.members.find((m) => String(m.request) === String(group.driverRequest));
            await notify(driver.user, "payment", `${req.me.name.split(" ")[0]} says they paid their share.`, `/groups/${group._id}`);
        }
        res.json(await viewOf(group._id, req.me));
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// POST /api/groups/:id/confirm-payment { userId }  -> driver got the money
router.post("/:id/confirm-payment", async (req, res) => {
    try {
        const group = await loadMyGroup(req, res);
        if (!group) return;
        const me = group.members.find((m) => String(m.user) === String(req.me._id));
        if (String(me.request) !== String(group.driverRequest)) return res.status(403).json({ error: "Only the driver can confirm" });
        const rider = group.members.find((m) => String(m.user) === String(req.body.userId));
        if (!rider || rider === me) return res.status(404).json({ error: "Rider not found" });
        rider.payment = "confirmed";
        await group.save();
        res.json(await viewOf(group._id, req.me));
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

export default router;
