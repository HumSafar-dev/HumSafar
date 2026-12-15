// A Google account on a college domain counts as verified straight away.
// Built-in: .ac.in, .edu.in, .edu. Add more with VERIFIED_EMAIL_DOMAINS
// (comma separated, e.g. "ljku.edu.in,gtu.ac.in").
export function isCollegeEmail(email = "") {
    const domain = email.toLowerCase().split("@")[1] || "";
    if (!domain) return false;
    const extra = (process.env.VERIFIED_EMAIL_DOMAINS || "").toLowerCase().split(",").map((d) => d.trim()).filter(Boolean);
    return /\.(ac\.in|edu\.in|edu)$/.test(domain) || extra.some((d) => domain === d || domain.endsWith(`.${d}`));
}

// ---- who may post requests and propose / join groups ----
// Only verified people. Anyone can browse.
export function whyBlocked(user) {
    switch (user.verificationStatus) {
        case "verified":
            return null;
        case "pending":
            return "Your ID photo is being reviewed. You can post or join rides once it's approved.";
        case "rejected":
            return `Your ID photo wasn't accepted${user.verificationNote ? `: ${user.verificationNote}` : ""}. Upload a new one to post or join rides.`;
        default:
            return "Upload a photo of your college ID to post or join rides.";
    }
}

// ---- the ID photo ----
// The web app shrinks the photo first (about 150-250 KB). The server only
// accepts small, real JPEG or PNG files. (Node can't re-compress images without
// an extra package, so the size limit is the server's protection.)
export const ID_PHOTO_MAX_BYTES = 600 * 1024;

const SIGNATURES = {
    "image/jpeg": [0xff, 0xd8, 0xff],
    "image/png": [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
};

// "data:image/jpeg;base64,...." -> { contentType, data } or throws an Error with a plain message.
export function parseIdPhoto(dataUrl) {
    const text = typeof dataUrl === "string" ? dataUrl : "";
    const comma = text.indexOf(",");
    const head = text.slice(0, comma);
    const declared = /^data:(image\/(?:jpeg|png));base64$/.exec(head)?.[1];
    if (comma < 0 || !declared) throw new Error("Send a JPEG or PNG photo");
    if (text.length > ID_PHOTO_MAX_BYTES * 1.4) throw new Error("That photo is too large. Maximum is 600 KB.");
    const data = Buffer.from(text.slice(comma + 1), "base64");
    if (data.length > ID_PHOTO_MAX_BYTES) throw new Error("That photo is too large. Maximum is 600 KB.");
    // The file's own first bytes must match, so a renamed file can't get through.
    const sig = SIGNATURES[declared];
    if (data.length < 200 || !sig.every((byte, i) => data[i] === byte)) throw new Error("That file isn't a real JPEG or PNG photo");
    return { contentType: declared, data };
}

// The reason an admin gives when rejecting a photo.
export function cleanReason(text) {
    const reason = String(text ?? "").replace(/\s+/g, " ").trim();
    if (reason.length < 3 || reason.length > 200) throw new Error("Give a short reason (3-200 characters) so the person can fix it");
    return reason;
}
