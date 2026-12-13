import { memberView } from "./views.js";
import { groupFare, upiLink } from "./fare.js";

// A group as shown to one of its members. Names and exact places are only
// shown once the group is confirmed (everyone accepted).
// `group` must have members.user and members.request populated.
export function groupView(group, viewer) {
    const exact = group.status === "confirmed" || group.status === "completed";
    const me = group.members.find((m) => String(m.user._id) === String(viewer._id));
    const members = group.members.map((m) => ({
        ...memberView(m.request, {
            // You always see your own request exactly.
            exact: exact || String(m.user._id) === String(viewer._id),
            viewerId: viewer._id,
        }),
        status: m.status,
        payment: m.payment,
    }));
    const fare = groupFare(members);

    // Settle-up details are only for confirmed / finished rides.
    let settle = null;
    const driverMember = group.members.find((m) => String(m.request._id) === String(group.driverRequest));
    if (exact && fare && driverMember) {
        const iAmDriver = String(driverMember.user._id) === String(viewer._id);
        const vpa = driverMember.user.upiId;
        settle = {
            iAmDriver,
            driverName: driverMember.user.name,
            amount: fare.perPerson,
            myPayment: me?.payment,
            // The driver's UPI id is shown only to the people who need to pay them.
            upiId: iAmDriver ? null : vpa || null,
            link: !iAmDriver && vpa ? upiLink({ vpa, name: driverMember.user.name, amount: fare.perPerson }) : null,
        };
    }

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
        members,
        fare,
        settle,
    };
}
