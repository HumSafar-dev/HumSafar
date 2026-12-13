import { memberView } from "./views.js";

// A group as shown to one of its members. Names and exact places are only
// shown once the group is confirmed (everyone accepted).
// `group` must have members.user and members.request populated.
export function groupView(group, viewer) {
    const exact = group.status === "confirmed" || group.status === "completed";
    const me = group.members.find((m) => String(m.user._id) === String(viewer._id));
    return {
        id: String(group._id),
        status: group.status,
        driverRequestId: String(group.driverRequest),
        proposedBy: String(group.proposedBy),
        myStatus: me?.status,
        exact,
        // The chat is open while the ride is coming up, closed after.
        chatOpen: group.status === "confirmed",
        createdAt: group.createdAt,
        completedAt: group.completedAt,
        members: group.members.map((m) => ({
            ...memberView(m.request, {
                // You always see your own request exactly.
                exact: exact || String(m.user._id) === String(viewer._id),
                viewerId: viewer._id,
            }),
            status: m.status,
            paid: m.paid,
        })),
    };
}
