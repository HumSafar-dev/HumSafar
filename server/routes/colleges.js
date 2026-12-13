import express from "express";
import College from "../models/College.js";
import User from "../models/User.js";
import { normalizeName, findDuplicate, NEARBY_KM } from "../lib/college.js";
import { collegeView } from "../lib/collegeDb.js";

const router = express.Router();
// Works before a profile exists: people pick a college while setting one up.

const NEW_PER_DAY = 5;
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET /api/colleges?q= -> approved colleges matching name or city, plus my own pending ones
router.get("/", async (req, res) => {
    const q = String(req.query.q || "").trim().slice(0, 80);
    const norm = normalizeName(q);
    const match = q
        ? { $or: [{ normalizedName: new RegExp(escapeRegex(norm)) }, { city: new RegExp(escapeRegex(q), "i") }] }
        : {};
    const found = await College.find({
        ...match,
        $and: [{ $or: [{ status: "approved" }, { status: "pending", addedByUid: req.user.uid }] }],
    })
        .sort({ normalizedName: 1 })
        .limit(60);
    // Names that start with what was typed come first.
    const rank = (c) => (c.normalizedName.startsWith(norm) ? 0 : 1);
    found.sort((a, b) => rank(a) - rank(b) || a.normalizedName.localeCompare(b.normalizedName));
    res.json(found.slice(0, 20).map(collegeView));
});

// POST /api/colleges { name, city, lat, lng } -> a pending college, or the one that already exists
router.post("/", async (req, res) => {
    try {
        const name = String(req.body.name || "").trim();
        const city = String(req.body.city || "").trim();
        const lat = Number(req.body.lat);
        const lng = Number(req.body.lng);
        if (name.length < 3 || name.length > 120) return res.status(400).json({ error: "Give the college name (3-120 characters)" });
        if (city.length > 80) return res.status(400).json({ error: "City is too long" });
        if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
            return res.status(400).json({ error: "Pick the college from the search results" });
        }

        // Already there? Same name anywhere, or a very similar name within ~300 m.
        const near = await College.find({
            $or: [
                { normalizedName: normalizeName(name) },
                { location: { $geoWithin: { $centerSphere: [[lng, lat], NEARBY_KM / 6378.1] } } },
            ],
        });
        const dup = findDuplicate(
            { name, lat, lng },
            near.map((c) => ({ id: c._id, name: c.name, normalizedName: c.normalizedName, lat: c.location.coordinates[1], lng: c.location.coordinates[0] }))
        );
        if (dup) return res.json({ ...collegeView(near.find((c) => String(c._id) === String(dup.id))), existing: true });

        const today = await College.countDocuments({ addedByUid: req.user.uid, createdAt: { $gte: new Date(Date.now() - 24 * 3600 * 1000) } });
        if (today >= NEW_PER_DAY) return res.status(429).json({ error: `You can add ${NEW_PER_DAY} new colleges a day. Try again tomorrow.` });

        try {
            const college = await College.create({ name, city, location: { type: "Point", coordinates: [lng, lat] }, status: "pending", addedByUid: req.user.uid, addedBy: (await User.findOne({ firebaseUid: req.user.uid }, "_id"))?._id });
            res.status(201).json(collegeView(college));
        } catch (err) {
            if (err.code !== 11000) throw err;
            // Someone added the same name a moment ago.
            res.json({ ...collegeView(await College.findOne({ normalizedName: normalizeName(name) })), existing: true });
        }
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

export default router;
