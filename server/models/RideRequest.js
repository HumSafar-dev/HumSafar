import mongoose from "mongoose";

const pointSchema = new mongoose.Schema(
    {
        label: { type: String, required: true, trim: true, maxlength: 300 },
        location: {
            type: { type: String, enum: ["Point"], default: "Point" },
            // GeoJSON order is [longitude, latitude]
            coordinates: { type: [Number], required: true },
        },
    },
    { _id: false }
);

const rideRequestSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        role: { type: String, enum: ["offering", "joining"], required: true },
        mode: {
            type: String,
            enum: ["walk", "two_wheeler", "shared_auto", "cab"],
            required: true,
        },
        seats: { type: Number, min: 0, max: 6, default: 0 },
        sameGenderOnly: { type: Boolean, default: false },
        detourOk: { type: Boolean, required: false },
        src: { type: pointSchema, required: true },
        dst: { type: pointSchema, required: true },
        date: { type: String, required: true },
        earliest: { type: String, required: true },
        latest: { type: String, required: true },
        distanceKm: { type: Number, default: 0 },
        // Set when a usual (recurring) ride posted this request
        usualRide: { type: mongoose.Schema.Types.ObjectId, ref: "UsualRide" },
        // True once we told the person a possible group exists
        matchNotified: { type: Boolean, default: false },
        // Requests this one must not be matched with again (someone declined)
        excluded: [{ type: mongoose.Schema.Types.ObjectId, ref: "RideRequest" }],
        status: {
            type: String,
            enum: ["open", "proposed", "matched", "cancelled", "completed"],
            default: "open",
        },
    },
    { timestamps: true }
);

// Lets MongoDB search by distance on the pickup point
rideRequestSchema.index({ "src.location": "2dsphere" });
rideRequestSchema.index({ date: 1, status: 1 });
// "my requests" and the open-request lookups by person
rideRequestSchema.index({ user: 1, status: 1, createdAt: -1 });
// A usual ride posts at most one request per day
rideRequestSchema.index({ usualRide: 1, date: 1 }, { unique: true, partialFilterExpression: { usualRide: { $exists: true } } });

export default mongoose.model("RideRequest", rideRequestSchema);