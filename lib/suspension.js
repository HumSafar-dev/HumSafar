import { formatIST } from "./dates";

// Same number as SUSPENSION_DAYS in server/lib/safetyRules.js (used for the admin button label).
export const SUSPENSION_DAYS = 7;

// When the person's suspension ends, or null if they aren't suspended right now.
export function suspendedUntilOf(profile) {
  const end = profile?.suspendedUntil ? new Date(profile.suspendedUntil) : null;
  return end && end > new Date() ? end : null;
}

export function suspendedMessage(profile) {
  const end = suspendedUntilOf(profile);
  if (!end) return "";
  return `Your account is suspended until ${formatIST(end)}. You can still browse, but you can't post, propose or join rides until then. If you think this is a mistake, please contact the HumSafar team.`;
}
