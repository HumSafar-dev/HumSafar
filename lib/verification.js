// Where people go to upload their college ID photo.
export const VERIFY_LINK = "/profile#verify";

export const STATUS_LABEL = {
  unverified: "not verified",
  pending: "pending review",
  verified: "verified",
  rejected: "rejected",
};

// One short line for each state, for banners and notices.
export function verifyMessage(profile) {
  switch (profile.verificationStatus) {
    case "pending":
      return "Your ID photo is being reviewed. You can post and join rides once it's approved.";
    case "rejected":
      return `Your ID photo wasn't accepted${profile.verificationNote ? `: ${profile.verificationNote}` : ""}. Upload a new one.`;
    default:
      return "Upload a photo of your college ID to post and join rides.";
  }
}
