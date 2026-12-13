// Turns database documents into what the API is allowed to show.
import { approxPoint, approxLabel, firstName } from "./privacy.js";
import { hhmmToMinutes } from "./time.js";

const toPoint = (p) => ({ lat: p.location.coordinates[1], lng: p.location.coordinates[0] });

// Plain object for the matching engine. `user` must be populated.
export function toMatchInput(request, blockedUsers = []) {
    return {
        id: String(request._id),
        userId: String(request.user._id),
        gender: request.user.gender,
        role: request.role,
        mode: request.mode,
        seats: request.seats,
        sameGenderOnly: !!request.sameGenderOnly,
        detourOk: !!request.detourOk,
        src: toPoint(request.src),
        dst: toPoint(request.dst),
        date: request.date,
        earliest: hhmmToMinutes(request.earliest),
        latest: hhmmToMinutes(request.latest),
        excluded: (request.excluded || []).map(String),
        blockedUsers: blockedUsers.map(String),
    };
}

// One person in a group. `exact` is only true for the viewer themself, or
// once the group is confirmed.
export function memberView(request, { exact, viewerId }) {
    const user = request.user;
    const src = toPoint(request.src);
    const dst = toPoint(request.dst);
    return {
        requestId: String(request._id),
        userId: String(user._id),
        isMe: String(user._id) === String(viewerId),
        name: exact ? user.name : firstName(user.name),
        gender: user.gender,
        verified: user.verificationStatus === "verified",
        // Like the name: only after the group is confirmed.
        college: exact ? user.collegeRef?.name || user.college || null : null,
        ratingAvg: user.ratingCount ? +user.ratingAvg.toFixed(1) : null,
        ratingCount: user.ratingCount || 0,
        role: request.role,
        mode: request.mode,
        date: request.date,
        earliest: request.earliest,
        latest: request.latest,
        distanceKm: request.distanceKm,
        exact,
        src: exact ? { ...src, label: request.src.label } : { ...approxPoint(src), label: approxLabel(request.src.label) },
        dst: exact ? { ...dst, label: request.dst.label } : { ...approxPoint(dst), label: approxLabel(request.dst.label) },
    };
}
