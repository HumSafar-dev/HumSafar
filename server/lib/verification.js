// A Google account on a college domain counts as verified straight away.
// Built-in: .ac.in, .edu.in, .edu. Add more with VERIFIED_EMAIL_DOMAINS
// (comma separated, e.g. "ljku.edu.in,gtu.ac.in").
export function isCollegeEmail(email = "") {
    const domain = email.toLowerCase().split("@")[1] || "";
    if (!domain) return false;
    const extra = (process.env.VERIFIED_EMAIL_DOMAINS || "").toLowerCase().split(",").map((d) => d.trim()).filter(Boolean);
    return /\.(ac\.in|edu\.in|edu)$/.test(domain) || extra.some((d) => domain === d || domain.endsWith(`.${d}`));
}
