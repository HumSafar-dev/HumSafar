import mongoose from "mongoose";

// A report about another rider. Reviewed by hand (admin) for now.
const reportSchema = new mongoose.Schema(
    {
        reporter: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        reported: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        group: { type: mongoose.Schema.Types.ObjectId, ref: "RideGroup" },
        reason: {
            type: String,
            enum: ["harassment", "unsafe", "no_show", "spam", "fake_profile", "other"],
            required: true,
        },
        details: { type: String, maxlength: 1000, default: "" },
    },
    { timestamps: true }
);

export default mongoose.model("Report", reportSchema);
