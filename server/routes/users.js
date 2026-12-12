import express from "express";
import User from "../models/User.js";

const router = express.Router();

// Create the user on first login, or update them if they already exist
router.post("/me", async (req, res) => {
  try {
    const { name, gender, college } = req.body;

    const user = await User.findOneAndUpdate(
      { firebaseUid: req.user.uid },
      {
        firebaseUid: req.user.uid,
        email: req.user.email,
        name: name || req.user.name || "Student",
        ...(gender !== undefined && { gender }),
        ...(college !== undefined && { college }),
      },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );

    res.status(201).json(user);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get my profile
router.get("/me", async (req, res) => {
  try {
    const user = await User.findOne({ firebaseUid: req.user.uid });
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update my profile (only these three fields can be changed)
router.patch("/me", async (req, res) => {
  try {
    const { name, gender, college } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (gender !== undefined) updates.gender = gender;
    if (college !== undefined) updates.college = college;

    const user = await User.findOneAndUpdate(
      { firebaseUid: req.user.uid },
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