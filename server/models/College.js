import mongoose from "mongoose";
import { normalizeName } from "../lib/college.js";

const collegeSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true, maxlength: 120 },
        // Lowercase, no punctuation: two spellings of one college collide here.
        normalizedName: { type: String, required: true, unique: true },
        city: { type: String, trim: true, default: "", maxlength: 80 },
        location: {
            type: { type: String, enum: ["Point"], default: "Point" },
            coordinates: { type: [Number], required: true }, // [lng, lat]
        },
        // Seeded colleges and ones an admin has checked are "approved".
        status: { type: String, enum: ["approved", "pending"], default: "pending", index: true },
        // Who suggested it. People can add a college while setting up their profile, before
        // they have a User record, so the Firebase uid is what we match on; addedBy is
        // filled in when they already have a profile.
        addedByUid: { type: String, index: true },
        addedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    },
    { timestamps: { createdAt: true, updatedAt: false } }
);
collegeSchema.index({ location: "2dsphere" });

collegeSchema.pre("validate", function () {
    this.normalizedName = normalizeName(this.name);
});

export default mongoose.model("College", collegeSchema);
