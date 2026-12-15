import mongoose from "mongoose";

// A report about another rider. Admins see these on /admin and mark them reviewed.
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
        // open: nobody has looked yet. reviewed: an admin has read it.
        status: { type: String, enum: ["open", "reviewed"], default: "open" },
        reviewedAt: Date,
        reviewedBy: { type: String, default: "" }, // the admin's sign-in uid
        reporterNotified: { type: Boolean, default: false }, // "we looked at your report" is sent once
    },
    { timestamps: true }
);

reportSchema.index({ reporter: 1, reported: 1, status: 1 });
reportSchema.index({ reported: 1 });
reportSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model("Report", reportSchema);
