import express from "express";
import User from "../models/User.js";
import { userView } from "../lib/userView.js";
import { isCollegeEmail } from "../lib/verification.js";
import { collegeUpdate } from "../lib/collegeDb.js";

const router = express.Router();

// Only these fields can be changed by the user.
function pickEditable(body) {
  const updates = {};
  for (const key of ["name", "gender", "upiId"]) {
    if (body[key] !== undefined) updates[key] = body[key];
  }
  return updates;
}

// Create the user on first login, or update them if they already exist
router.post("/me", async (req, res) => {
  try {
    const updates = { ...pickEditable(req.body), ...(await collegeUpdate(req.body, req.user.uid)) };
    // A name is only filled in from the Google account the first time.
    const fallbackName = updates.name ? {} : { $setOnInsert: { name: req.user.name || "Student" } };
    const user = await User.findOneAndUpdate(
      { firebaseUid: req.user.uid },
      { $set: { email: req.user.email, ...updates }, ...fallbackName },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    ).populate("collegeRef");
    // A Google account on a college domain is verified straight away.
    if (user.verificationStatus !== "verified" && req.user.emailVerified && isCollegeEmail(user.email)) {
      user.verificationStatus = "verified";
      user.verificationNote = "";
      await user.save();
    }
    res.status(201).json(userView(user));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get my profile
router.get("/me", async (req, res) => {
  try {
    const user = await User.findOne({ firebaseUid: req.user.uid }).populate("collegeRef");
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(userView(user));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update my profile
router.patch("/me", async (req, res) => {
  try {
    const user = await User.findOneAndUpdate({ firebaseUid: req.user.uid }, { ...pickEditable(req.body), ...(await collegeUpdate(req.body, req.user.uid)) }, {
      new: true,
      runValidators: true,
    }).populate("collegeRef");
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(userView(user));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
