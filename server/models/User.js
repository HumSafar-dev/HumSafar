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
        college: { type: String, trim: true, default: "" },
        verificationStatus: {
            type: String,
            enum: ["unverified", "pending", "verified"],
            default: "unverified",
        },
        isAdmin: { type: Boolean, default: false },
    },
    { timestamps: true }
)

export default mongoose.model("User", userSchema);
