// College helpers that need the database.
import mongoose from "mongoose";
import College from "../models/College.js";
import User from "../models/User.js";
import { normalizeName } from "./college.js";

export const collegeView = (c) => (c ? { id: String(c._id), name: c.name, city: c.city, status: c.status } : null);

// What a profile update may set for the college. Returns the fields to $set.
// A person can pick any approved college, or a pending one they added.
export async function collegeUpdate(body, uid) {
    if (body.collegeId === undefined) return {};
    if (!body.collegeId) return { collegeRef: null, college: "" };
    const college = mongoose.isValidObjectId(body.collegeId) && (await College.findById(body.collegeId));
    if (!college || (college.status !== "approved" && college.addedByUid !== uid)) {
        throw new Error("That college isn't available");
    }
    return { collegeRef: college._id, college: college.name };
}

// People who typed a college name before the picker existed: link them when
// their text matches an approved college. Safe to run any time.
export async function linkLegacyColleges() {
    const people = await User.find({ collegeRef: null, college: { $ne: "" } }, "college");
    if (!people.length) return 0;
    const approved = await College.find({ status: "approved" }, "name normalizedName");
    const byName = new Map(approved.map((c) => [c.normalizedName, c]));
    const ops = [];
    for (const p of people) {
        const hit = byName.get(normalizeName(p.college));
        if (hit) ops.push({ updateOne: { filter: { _id: p._id }, update: { collegeRef: hit._id, college: hit.name } } });
    }
    if (ops.length) await User.bulkWrite(ops);
    return ops.length;
}

// The person who suggested a college, as a User (they may have no profile yet).
export async function suggestedBy(college) {
    if (college.addedBy) return User.findById(college.addedBy, "name email");
    return college.addedByUid ? User.findOne({ firebaseUid: college.addedByUid }, "name email") : null;
}
