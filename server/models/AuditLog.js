import mongoose from "mongoose";

// Who did what in the admin area. People are stored by id only (their names are looked up when the
// log is shown, so a deleted account shows as "Deleted user"). A college is stored by name,
// because merging or rejecting removes it.
const auditLogSchema = new mongoose.Schema(
    {
        adminUid: { type: String, required: true }, // the admin's sign-in uid, or "auto" for automatic actions
        action: { type: String, required: true },
        targetType: { type: String, enum: ["user", "college"], required: true },
        targetId: { type: String, required: true },
        targetLabel: { type: String, default: "", maxlength: 200 },
        note: { type: String, default: "", maxlength: 300 }, // e.g. the reason given when rejecting
    },
    { timestamps: { createdAt: true, updatedAt: false } }
);

auditLogSchema.index({ createdAt: -1 });

export default mongoose.model("AuditLog", auditLogSchema);
