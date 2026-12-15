import express from "express";
import User from "../models/User.js";
import { userView } from "../lib/userView.js";
import { isCollegeEmail } from "../lib/verification.js";
import { collegeUpdate } from "../lib/collegeDb.js";
import { CONSENT_VERSION } from "../lib/consent.js";
import { deleteAccount } from "../lib/accountDeletion.js";
import { rateLimit } from "../lib/rateLimit.js";
import { adminAuth } from "../firebaseAdmin.js";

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
    // A new account needs the person to have agreed to the privacy policy and terms.
    const isNew = !(await User.exists({ firebaseUid: req.user.uid }));
    if (isNew && req.body.acceptTerms !== true) {
      return res.status(400).json({ error: "Please agree to the Terms and the Privacy Policy to create your account." });
    }
    const updates = { ...pickEditable(req.body), ...(await collegeUpdate(req.body, req.user.uid)) };
    // A name is only filled in from the Google account the first time.
    const fallbackName = updates.name ? {} : { $setOnInsert: { name: req.user.name || "Student" } };
    const user = await User.findOneAndUpdate(
      { firebaseUid: req.user.uid },
      { $set: { email: req.user.email, ...updates, ...(isNew && { consentAt: new Date(), consentVersion: CONSENT_VERSION }) }, ...fallbackName },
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

// People who signed up before the policy existed agree to it here.
router.post("/me/consent", async (req, res) => {
  try {
    const user = await User.findOneAndUpdate(
      { firebaseUid: req.user.uid },
      { consentAt: new Date(), consentVersion: CONSENT_VERSION },
      { new: true }
    ).populate("collegeRef");
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(userView(user));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete my account and data. The body must say {"confirm": "DELETE"} so it can't happen by accident.
router.delete("/me", rateLimit({ max: 3, windowMs: 60 * 60 * 1000 }), async (req, res) => {
  try {
    if (req.body?.confirm !== "DELETE") return res.status(400).json({ error: 'To delete your account, send {"confirm": "DELETE"}.' });
    const user = await User.findOne({ firebaseUid: req.user.uid });
    if (!user) return res.status(404).json({ error: "User not found" });
    // With dev auth the uid is made up, so there is no real sign-in account to delete.
    const deleteAuthUser = process.env.ALLOW_DEV_AUTH === "true" ? null : (uid) => adminAuth.deleteUser(uid);
    res.json(await deleteAccount(user, { deleteAuthUser }));
  } catch (err) {
    console.error("account deletion failed:", err.message);
    res.status(500).json({ error: "Could not delete the account. Please try again." });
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
