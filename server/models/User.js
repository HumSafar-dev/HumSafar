import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        firebaseUid: { type: String, required: true, unique: true },
        email: { type: String, required: true, lowercase: true, trim: true, maxlength: 200, index: true },
        name: { type: String, required: true, trim: true, maxlength: 100 },
        gender: {
            type: String,
            enum: ["male", "female", "other"],
            default: "other",
        },
        // Old free-text college. Kept readable; mirrors collegeRef's name once one is chosen.
        college: { type: String, trim: true, default: "" },
        collegeRef: { type: mongoose.Schema.Types.ObjectId, ref: "College", index: true },
        // Where riders can send their share of the fare. Only shown to confirmed group members.
        upiId: { type: String, trim: true, default: "", maxlength: 60 },
        verificationStatus: {
            type: String,
            // unverified: nothing uploaded yet. pending: photo waiting for an admin.
            // rejected: an admin said no (see verificationNote). verified: can post and join rides.
            enum: ["unverified", "pending", "verified", "rejected"],
            default: "unverified",
        },
        // The admin's reason, shown to the person when their ID photo is rejected.
        verificationNote: { type: String, trim: true, default: "" },
        // Suspension: until this date the person can browse but not post, propose or join.
        // Once the date has passed it simply stops counting (see lib/safetyRules.js).
        suspendedUntil: Date,
        suspendedAt: Date,
        suspendedReason: { type: String, default: "" },
        suspendedBy: { type: String, default: "" }, // an admin's sign-in uid, or "auto"
        // Which version of the privacy policy and terms the person agreed to, and when.
        consentAt: Date,
        consentVersion: String,
        // Set when the person deleted their account: the record stays as an empty shell (see lib/accountDeletion.js).
        deletedAt: Date,
        ratingAvg: { type: Number, default: 0 },
        ratingCount: { type: Number, default: 0 },
        // People I have blocked: never matched, never chatted with
        blocked: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    },
    { timestamps: true }
)

export default mongoose.model("User", userSchema);
