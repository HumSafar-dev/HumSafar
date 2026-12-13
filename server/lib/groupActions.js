// Things that change a group's state: confirm, remove a member, expire.
import RideGroup from "../models/RideGroup.js";
import RideRequest from "../models/RideRequest.js";
import { notify } from "./notify.js";
import { announceChatClosed } from "./chat.js";

export const PROPOSAL_TTL_HOURS = 12;

export async function populateGroup(query) {
    const college = { path: "collegeRef", select: "name city status" };
    return query
        .populate({ path: "members.user", populate: college })
        .populate({ path: "members.request", populate: { path: "user", populate: college } });
}

// Once everyone accepted, the group becomes a confirmed ride.
export async function confirmIfReady(group) {
    if (group.status !== "proposed") return;
    if (!group.members.every((m) => m.status === "accepted")) return;
    group.status = "confirmed";
    await group.save();
    await RideRequest.updateMany({ _id: { $in: group.members.map((m) => m.request) } }, { status: "matched" });
    await notify(
        group.members.map((m) => m.user),
        "confirmed",
        "Your ride group is confirmed. Say hi in the chat!",
        `/groups/${group._id}`
    );
}

// Cancels a group and puts everyone's requests back in the pool.
async function dissolve(group, reason) {
    group.status = "cancelled";
    await group.save();
    await RideRequest.updateMany(
        { _id: { $in: group.members.map((m) => m.request) }, status: { $in: ["proposed", "matched"] } },
        { status: "open" }
    );
    await notify(group.members.map((m) => m.user), "group_cancelled", reason, "/my-rides");
}

/**
 * Takes one person out of a group (they declined, or left a confirmed ride).
 * They will not be matched with these people again. If the group can no
 * longer work (no driver, or nobody to ride with) it is dissolved.
 */
export async function removeMember(group, userId, { leaving }) {
    const leaver = group.members.find((m) => String(m.user) === String(userId));
    const others = group.members.filter((m) => m !== leaver);
    const otherRequestIds = others.map((m) => m.request);

    await RideRequest.updateOne(
        { _id: leaver.request },
        { status: leaving ? "cancelled" : "open", $addToSet: { excluded: { $each: otherRequestIds } } }
    );
    await RideRequest.updateMany({ _id: { $in: otherRequestIds } }, { $addToSet: { excluded: leaver.request } });

    group.members = others;
    const driverStays = others.some((m) => String(m.request) === String(group.driverRequest));
    if (!driverStays || others.length < 2) {
        await dissolve(group, leaving ? "Someone left, so the ride group was cancelled." : "Someone declined, so the proposal was cancelled.");
        return;
    }
    await group.save();
    await notify(others.map((m) => m.user), "member_left", "A rider left your group.", `/groups/${group._id}`);
    await confirmIfReady(group);
}

// Proposals nobody answered stop blocking people after a while.
export async function expireStaleProposals() {
    const cutoff = new Date(Date.now() - PROPOSAL_TTL_HOURS * 3600 * 1000);
    const stale = await RideGroup.find({ status: "proposed", createdAt: { $lt: cutoff } });
    for (const g of stale) await dissolve(g, "A proposal went unanswered and expired.");
}

// The ride happened: close the chat, mark requests done, ask for ratings.
export async function finishGroup(group) {
    group.status = "completed";
    group.completedAt = new Date();
    await group.save();
    await RideRequest.updateMany({ _id: { $in: group.members.map((m) => m.request) } }, { status: "completed" });
    announceChatClosed(group._id);
    await notify(group.members.map((m) => m.user), "rate", "How was the ride? Rate your co-riders.", `/groups/${group._id}`);
}
