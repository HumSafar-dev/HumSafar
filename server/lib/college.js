// Pure helpers for college names: normalising and spotting duplicates.
import { haversineKm } from "../matching/matching.js";

// "St. Xavier's  College" -> "st xaviers college". Used to catch duplicates.
export function normalizeName(name = "") {
    return String(name)
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[̀-ͯ]/g, "") // accents
        .replace(/['’`]/g, "") // xavier's -> xaviers
        .replace(/&/g, " and ")
        .replace(/[^\p{L}\p{N}]+/gu, " ") // other punctuation -> space
        .trim()
        .replace(/\s+/g, " ");
}

// 0..1 overlap of letter pairs ("Dice coefficient"). 1 means the same.
export function similarity(a, b) {
    const x = normalizeName(a);
    const y = normalizeName(b);
    if (x === y) return 1;
    if (x.length < 2 || y.length < 2) return 0;
    const pairs = (s) => {
        const map = new Map();
        for (let i = 0; i < s.length - 1; i++) {
            const p = s.slice(i, i + 2);
            map.set(p, (map.get(p) || 0) + 1);
        }
        return map;
    };
    const px = pairs(x);
    const py = pairs(y);
    let shared = 0;
    for (const [p, n] of px) shared += Math.min(n, py.get(p) || 0);
    return (2 * shared) / (x.length - 1 + (y.length - 1));
}

export const NEARBY_KM = 0.3; // "about 300 m"
export const SIMILAR_ENOUGH = 0.75;

// Is `candidate` ({ name, lat, lng }) the same college as one in `existing`
// (each { name, normalizedName, lat, lng })? Same normalised name, or a very
// similar name within 300 m. Returns the existing one, or null.
export function findDuplicate(candidate, existing) {
    const norm = normalizeName(candidate.name);
    const exact = existing.find((c) => (c.normalizedName ?? normalizeName(c.name)) === norm);
    if (exact) return exact;
    return (
        existing.find(
            (c) =>
                haversineKm(candidate, c) <= NEARBY_KM && similarity(candidate.name, c.name) >= SIMILAR_ENOUGH
        ) || null
    );
}
