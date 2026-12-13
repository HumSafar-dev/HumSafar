import mongoose from "mongoose";

// A student ID photo waiting for an admin to look at it.
// Kept in MongoDB (free hosts have throwaway disks) and deleted once decided.
const idPhotoSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
        contentType: { type: String, enum: ["image/jpeg", "image/png"], required: true },
        data: { type: Buffer, required: true },
    },
    { timestamps: true }
);

export default mongoose.model("IdPhoto", idPhotoSchema);
