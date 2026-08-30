// HumSafar matching engine — pure functions, no DOM/Firebase dependencies.
// Exposed both as ES module exports (for future bundling) and as `window.Matching`
// (for plain <script> usage in index.html without a build step).

const DEFAULT_TIME_TOLERANCE_MIN = 30;
const DEFAULT_PROXIMITY_KM = 1.2;
const FLEXIBLE_PROXIMITY_KM = 2.5;
const EARTH_RADIUS_KM = 6371;

/**
 * Request shape (see PLANNING.md):
 * {
 *   id, name, gender, sameGenderOnly, role, mode, flexiblePickup,
 *   source: { lat, lng }, destination: { lat, lng },
 *   earliestTime, latestTime,  // minutes-since-midnight (numbers) or comparable values
 *   seats  // only meaningful when role === 'offering'
 * }
 */

function haversineKm(a, b) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

function modeCompatible(a, b) {
  return a.mode === b.mode;
}

function genderCompatible(a, b) {
  if (a.sameGenderOnly && a.gender !== b.gender) return false;
  if (b.sameGenderOnly && b.gender !== a.gender) return false;
  return true;
}

function timeWindowsOverlap(a, b, toleranceMin = DEFAULT_TIME_TOLERANCE_MIN) {
  // Overlap if [a.earliest - tol, a.latest + tol] intersects [b.earliest, b.latest]
  const aStart = a.earliestTime - toleranceMin;
  const aEnd = a.latestTime + toleranceMin;
  return aStart <= b.latestTime && b.earliestTime <= aEnd;
}

function proximityAllowedKm(a, b) {
  return a.flexiblePickup || b.flexiblePickup
    ? FLEXIBLE_PROXIMITY_KM
    : DEFAULT_PROXIMITY_KM;
}

function locationsCompatible(a, b) {
  const srcDist = haversineKm(a.source, b.source);
  const dstDist = haversineKm(a.destination, b.destination);
  const allowedKm = proximityAllowedKm(a, b);
  return srcDist <= allowedKm && dstDist <= allowedKm;
}

/**
 * Checks whether two requests are compatible with each other for grouping.
 */
function areCompatible(a, b, options = {}) {
  const toleranceMin = options.timeToleranceMin ?? DEFAULT_TIME_TOLERANCE_MIN;
  return (
    modeCompatible(a, b) &&
    genderCompatible(a, b) &&
    timeWindowsOverlap(a, b, toleranceMin) &&
    locationsCompatible(a, b)
  );
}

/**
 * Groups requests into matched clusters.
 *
 * Strategy: each group is anchored by an "offering" request (a driver with
 * seats). Compatible "joining" requests are added up to seat capacity.
 * Any requests that can't be grouped (no compatible offering found, or an
 * offering with no compatible joiners) are returned separately as unmatched.
 *
 * Returns: { groups: [{ offering, joiners: [...] }], unmatched: [...] }
 */
function matchRequests(requests, options = {}) {
  const offerings = requests.filter((r) => r.role === "offering");
  const joiners = requests.filter((r) => r.role === "joining");

  const claimedJoinerIds = new Set();
  const groups = [];

  for (const offering of offerings) {
    const seatLimit = offering.seats ?? 0;
    if (seatLimit <= 0) continue;

    const compatibleJoiners = joiners.filter(
      (j) => !claimedJoinerIds.has(j.id) && areCompatible(offering, j, options)
    );

    // Take up to seatLimit joiners, closest source-distance first.
    compatibleJoiners.sort(
      (x, y) =>
        haversineKm(offering.source, x.source) -
        haversineKm(offering.source, y.source)
    );
    const taken = compatibleJoiners.slice(0, seatLimit);

    if (taken.length > 0) {
      taken.forEach((j) => claimedJoinerIds.add(j.id));
      groups.push({ offering, joiners: taken });
    }
  }

  const matchedOfferingIds = new Set(groups.map((g) => g.offering.id));
  const unmatched = requests
    .filter((r) => {
      if (r.role === "offering") return !matchedOfferingIds.has(r.id);
      return !claimedJoinerIds.has(r.id);
    })
    .map((r) => ({
      ...r,
      status: r.role === "offering" ? "waiting for riders" : "no match found",
    }));

  return { groups, unmatched };
}

const Matching = {
  haversineKm,
  modeCompatible,
  genderCompatible,
  timeWindowsOverlap,
  locationsCompatible,
  areCompatible,
  matchRequests,
  DEFAULT_TIME_TOLERANCE_MIN,
  DEFAULT_PROXIMITY_KM,
  FLEXIBLE_PROXIMITY_KM,
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = Matching;
}
if (typeof window !== "undefined") {
  window.Matching = Matching;
}
