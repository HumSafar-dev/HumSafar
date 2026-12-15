import User from "../models/User.js";
import RideRequest from "../models/RideRequest.js";
import RideGroup from "../models/RideGroup.js";
import UsualRide from "../models/UsualRide.js";
import Notification from "../models/Notification.js";
import IdPhoto from "../models/IdPhoto.js";
import ChatMessage from "../models/ChatMessage.js";
import Rating from "../models/Rating.js";
import { removeMember } from "./groupActions.js";
import { approxLabel, approxPoint } from "./privacy.js";

// What the account record turns into. The record itself stays, because other people's finished
// rides still point at it (deleting it would break their group pages). Nothing in it identifies anyone.
export function tombstone(userId, now = new Date()) {
    return {
        $set: {
            firebaseUid: `deleted-${userId}`,
            email: `deleted-${userId}@deleted.invalid`,
            name: "Deleted user",
            gender: "other",
            college: "",
            upiId: "",
            verificationStatus: "unverified",
            verificationNote: "",
            blocked: [],
            suspendedReason: "",
            suspendedBy: "",
            deletedAt: now,
        },
        $unset: { collegeRef: 1, consentAt: 1, consentVersion: 1, suspendedUntil: 1, suspendedAt: 1 },
    };
}

// Removes a person's data. `deleteAuthUser(uid)` removes their sign-in (Google account link) as well.
//  - Gone: ID photo, notifications, usual rides, chat messages, ratings about them, name, email,
//    sign-in id, college, UPI id, blocks, and every ride request that isn't part of someone else's ride.
//  - Kept, with the address cut down to the wider area (as strangers already saw it): requests that
//    belong to rides other people took part in.
//  - Kept without any name or email: reports they filed or received, for safety review.
export async function deleteAccount(user, { deleteAuthUser } = {}) {
    const uid = user.firebaseUid;
    const id = user._id;

    // Out of any ride that hasn't happened yet, the way leaving works, so nobody waits for them.
    const live = await RideGroup.find({ status: { $in: ["proposed", "confirmed"] }, "members.user": id });
    for (const group of live) await removeMember(group, id, { leaving: group.status === "confirmed" });

    // Requests that finished or cancelled groups still refer to are kept, but made vague.
    const groups = await RideGroup.find({ "members.user": id }, "members");
    const shared = new Set(groups.flatMap((g) => g.members.filter((m) => String(m.user) === String(id)).map((m) => String(m.request))));
    for (const request of await RideRequest.find({ _id: { $in: [...shared] } })) {
        for (const end of ["src", "dst"]) {
            const [lng, lat] = request[end].location.coordinates;
            const near = approxPoint({ lat, lng });
            request[end].label = approxLabel(request[end].label);
            request[end].location.coordinates = [near.lng, near.lat];
        }
        await request.save();
    }
    const requests = await RideRequest.deleteMany({ user: id, _id: { $nin: [...shared] } });

    await Promise.all([
        UsualRide.deleteMany({ user: id }),
        Notification.deleteMany({ user: id }),
        IdPhoto.deleteMany({ user: id }),
        ChatMessage.deleteMany({ sender: id }),
        Rating.deleteMany({ to: id }),
    ]);

    await User.updateOne({ _id: id }, tombstone(id));

    let authDeleted = false;
    if (deleteAuthUser) {
        try {
            await deleteAuthUser(uid);
            authDeleted = true;
        } catch (err) {
            console.error("could not delete the sign-in account:", err.message); // the data is already gone
        }
    }
    return { ok: true, authDeleted, requestsDeleted: requests.deletedCount, requestsKept: shared.size };
}
