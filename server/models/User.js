import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        firebaseUid: { type: String, required: true, unique: true },
        email: { type: String, required: true, lowercase: true, trim: true },
        name: { type: String, required: true, trim: true },
        gender: {
            type: String,
            enum: ["male", "female", "other"],
            default: "other",
        },
        // Old free-text college. Kept readable; mirrors collegeRef's name once one is chosen.
        college: { type: String, trim: true, default: "" },
        collegeRef: { type: mongoose.Schema.Types.ObjectId, ref: "College", index: true },
        // Where riders can send their share of the fare. Only shown to confirmed group members.
        upiId: { type: String, trim: true, default: "" },
        verificationStatus: {
            type: String,
            enum: ["unverified", "pending", "verified"],
            default: "unverified",
        },
        isAdmin: { type: Boolean, default: false },
        ratingAvg: { type: Number, default: 0 },
        ratingCount: { type: Number, default: 0 },
        // People I have blocked: never matched, never chatted with
        blocked: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    },
    { timestamps: true }
)

export default mongoose.model("User", userSchema);
