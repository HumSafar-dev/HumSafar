import mongoose from "mongoose";

// A group of riders heading the same way. It starts as a proposal; once every
// member has accepted it is confirmed (exact locations + chat open); after the
// ride it is completed (chat closes, ratings open).
const memberSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        request: { type: mongoose.Schema.Types.ObjectId, ref: "RideRequest", required: true },
        status: { type: String, enum: ["pending", "accepted"], default: "pending" },
        // Settle-up: the rider says they paid, then the driver confirms.
        payment: { type: String, enum: ["unpaid", "marked", "confirmed"], default: "unpaid" },
    },
    { _id: false }
);

const rideGroupSchema = new mongoose.Schema(
    {
        driverRequest: { type: mongoose.Schema.Types.ObjectId, ref: "RideRequest", required: true },
        proposedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        members: [memberSchema],
        status: {
            type: String,
            enum: ["proposed", "confirmed", "completed", "cancelled"],
            default: "proposed",
        },
        completedAt: Date,
    },
    { timestamps: true }
);

rideGroupSchema.index({ "members.user": 1, status: 1 });

export default mongoose.model("RideGroup", rideGroupSchema);
