// Pure matching functions. No database, no network, no Express: give it plain
// request objects and it gives back groups. That keeps it easy to test.
//
// A request looks like:
// {
//   id, userId, gender, role: "offering" | "joining", mode,
//   seats, sameGenderOnly, detourOk,
//   src: { lat, lng }, dst: { lat, lng },
//   date: "YYYY-MM-DD", earliest: minutes since midnight, latest: minutes,
//   excluded: [ids of requests this one must not be matched with],
//   blockedUsers: [ids of users this requester has blocked]
// }

export const TIME_TOLERANCE_MIN = 30;
export const PICKUP_RADIUS_KM = 1.2;
export const DETOUR_RADIUS_KM = 2.5;

// Most joiners one offerer can take, by mode.
const MAX_JOINERS = { two_wheeler: 1, walk: 3, shared_auto: 3, cab: 3 };

export function haversineKm(a, b) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(b.lat - a.lat);
    const dLng = toRad(b.lng - a.lng);
    const h =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.sqrt(h));
}

// How many joiners this offering request can take.
export function capacityOf(offering) {
    const modeMax = MAX_JOINERS[offering.mode] ?? 3;
    if (offering.mode === "walk") return modeMax; // walking has no seats
    return Math.max(0, Math.min(modeMax, offering.seats ?? 1));
}

export function genderOk(a, b) {
    if (a.sameGenderOnly && a.gender !== b.gender) return false;
    if (b.sameGenderOnly && b.gender !== a.gender) return false;
    return true;
}

// Windows match when the gap between them is at most the tolerance.
export function timeOk(a, b) {
    return (
        a.earliest <= b.latest + TIME_TOLERANCE_MIN &&
        b.earliest <= a.latest + TIME_TOLERANCE_MIN
    );
}

// Can these two requests share a ride? (Symmetric; role is checked elsewhere.)
export function isCompatible(a, b) {
    if (a.id === b.id || a.userId === b.userId) return false;
    if (a.date !== b.date) return false;
    if (a.mode !== b.mode) return false;
    if (a.excluded?.includes(b.id) || b.excluded?.includes(a.id)) return false;
    if (a.blockedUsers?.includes(b.userId) || b.blockedUsers?.includes(a.userId)) return false;
    if (!genderOk(a, b)) return false;
    if (!timeOk(a, b)) return false;

    const radius = a.detourOk || b.detourOk ? DETOUR_RADIUS_KM : PICKUP_RADIUS_KM;
    // Pickups must be close, and they must be heading to roughly the same place.
    return haversineKm(a.src, b.src) <= radius && haversineKm(a.dst, b.dst) <= radius;
}

/**
 * Builds ride groups from a list of open requests.
 * Each group is anchored by one "offering" request plus its joiners.
 *
 * Returns:
 *   groups:    [{ driver, joiners: [...] }]  (at least one joiner)
 *   waiting:   offering requests with nobody to take yet
 *   unmatched: joining requests with nobody to ride with yet
 */
export function computeGroups(requests) {
    const offerings = requests.filter((r) => r.role === "offering");
    const joiners = requests.filter((r) => r.role === "joining");
    const taken = new Set();
    const groups = [];
    const waiting = [];

    for (const driver of offerings) {
        const cap = capacityOf(driver);
        const candidates = joiners
            .filter((j) => !taken.has(j.id) && isCompatible(driver, j))
            .sort((x, y) => haversineKm(driver.src, x.src) - haversineKm(driver.src, y.src));

        const chosen = [];
        for (const c of candidates) {
            if (chosen.length >= cap) break;
            // Joiners also ride together, so respect their gender preferences too.
            if (chosen.every((other) => genderOk(other, c))) chosen.push(c);
        }

        if (chosen.length === 0) {
            waiting.push(driver);
            continue;
        }
        chosen.forEach((c) => taken.add(c.id));
        groups.push({ driver, joiners: chosen });
    }

    const unmatched = joiners.filter((j) => !taken.has(j.id));
    return { groups, waiting, unmatched };
}
