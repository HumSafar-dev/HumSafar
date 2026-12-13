import mongoose from "mongoose";

const chatMessageSchema = new mongoose.Schema(
    {
        group: { type: mongoose.Schema.Types.ObjectId, ref: "RideGroup", required: true },
        sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        text: { type: String, required: true, maxlength: 500 },
        kind: { type: String, enum: ["text", "sos"], default: "text" },
    },
    { timestamps: { createdAt: true, updatedAt: false } }
);

chatMessageSchema.index({ group: 1, createdAt: 1 });

export default mongoose.model("ChatMessage", chatMessageSchema);
