import mongoose from "mongoose";

// One rider rating another after a completed ride.
const ratingSchema = new mongoose.Schema(
    {
        group: { type: mongoose.Schema.Types.ObjectId, ref: "RideGroup", required: true },
        from: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        to: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        stars: { type: Number, min: 1, max: 5, required: true },
        comment: { type: String, maxlength: 300, default: "" },
    },
    { timestamps: true }
);

// You can rate each person once per ride.
ratingSchema.index({ group: 1, from: 1, to: 1 }, { unique: true });

export default mongoose.model("Rating", ratingSchema);
