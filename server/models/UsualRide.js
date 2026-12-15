import mongoose from "mongoose";

const pointSchema = new mongoose.Schema(
    {
        label: { type: String, required: true, trim: true, maxlength: 300 },
        location: {
            type: { type: String, enum: ["Point"], default: "Point" },
            coordinates: { type: [Number], required: true }, // [lng, lat]
        },
    },
    { _id: false }
);

// A commute that repeats ("every Mon-Fri at 9"). A background job posts the
// real ride request for each upcoming day.
const usualRideSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
        role: { type: String, enum: ["offering", "joining"], required: true },
        mode: { type: String, enum: ["walk", "two_wheeler", "shared_auto", "cab"], required: true },
        seats: { type: Number, min: 0, max: 6, default: 0 },
        sameGenderOnly: { type: Boolean, default: false },
        detourOk: { type: Boolean, default: false },
        src: { type: pointSchema, required: true },
        dst: { type: pointSchema, required: true },
        earliest: { type: String, required: true },
        latest: { type: String, required: true },
        distanceKm: { type: Number, default: 0 },
        days: { type: [{ type: Number, min: 0, max: 6 }], validate: (v) => v.length > 0 }, // 0 = Sunday
        active: { type: Boolean, default: true },
    },
    { timestamps: true }
);

export default mongoose.model("UsualRide", usualRideSchema);
