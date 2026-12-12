import express from "express";
import User from "../models/User.js";

const router = express.Router();

// Create the user on first login, or update them if they already exist
router.post("/", async (req, res) => {
    try {
        const { firebaseUid, email, name, gender, college } = req.body;

        if (!firebaseUid || !email || !name) {
            return res
                .status(400)
                .json({ error: "firebaseUid, email and name are required "});
        }

        const user = await User.findOneAndUpdate(
            { firebaseUid },
            { firebaseUid, email, name, gender, college },
            { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
        );

        res.status(201).json(user);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// Get one user
router.get("/:firebaseUid", async (req, res) => {
    try {
        const user = await User.findOne({ firebaseUid: req.params.firebaseUid });
        if (!user) return res.status(404).json({ error: "User not found" });
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Update profile fields (naame, gender, college) only these three can be changed
router.patch("/:firebaseUid", async (req, res) => {
    try {
        const { name, gender, college } = req.body;
        const updates = {};
        if (name !== undefined) updates.name = name;
        if (gender !== undefined) updates.gender = gender;
        if (college !== undefined) updates.college = college;

        const user = await User.findOneAndUpdate(
            { firebaseUid: req.params.firebaseUid },
            updates,
            { new: true, runValidators: true }
        );
        if (!user) return res.status(404).json({ error: "User not found" });
        res.json(user);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

export default router;