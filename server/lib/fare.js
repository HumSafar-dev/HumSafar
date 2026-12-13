// Fare estimate and split. Numbers are rough per-km rates in rupees, meant to
// give people a fair starting point: edit them here.
export const RATE_PER_KM = { walk: 0, two_wheeler: 6, shared_auto: 12, cab: 18 };

/**
 * Splits the driver's trip cost evenly between everyone in the group.
 * `distanceKm` is the road distance for the trip (from OSRM, taken when the
 * ride was requested). Returns whole rupees.
 */
export function estimateFare({ mode, distanceKm, riders }) {
    const rate = RATE_PER_KM[mode] ?? RATE_PER_KM.cab;
    const total = Math.round(distanceKm * rate);
    const perPerson = riders > 0 ? Math.ceil(total / riders) : total;
    return {
        distanceKm: +distanceKm.toFixed(1),
        ratePerKm: rate,
        total,
        riders,
        perPerson,
        // What each person saves compared with taking the same trip alone
        savingsPerPerson: Math.max(0, total - perPerson),
    };
}

// `members` are group member views (role, mode, distanceKm).
export function groupFare(members) {
    const driver = members.find((m) => m.role === "offering");
    if (!driver) return null;
    return estimateFare({ mode: driver.mode, distanceKm: driver.distanceKm || 0, riders: members.length });
}

// Link that opens a UPI app with the amount filled in.
export function upiLink({ vpa, name, amount }) {
    const q = new URLSearchParams({ pa: vpa, pn: name, am: String(amount), cu: "INR", tn: "HumSafar ride" });
    return `upi://pay?${q.toString().replace(/\+/g, "%20")}`;
}
