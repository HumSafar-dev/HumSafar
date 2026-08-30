// HumSafar — geocoding (Nominatim) and road-distance (OSRM) helpers.
// Plain fetch wrappers, no framework/DOM dependencies beyond `fetch`.

const NOMINATIM_BASE = "https://nominatim.openstreetmap.org";
const OSRM_BASE = "https://router.project-osrm.org";

/**
 * Address -> candidate list, for autocomplete.
 * Nominatim's usage policy requires an identifying Referer or User-Agent;
 * browsers send Referer automatically, which is sufficient for this
 * project's low-volume, non-commercial use. Heavier traffic would need a
 * self-hosted Nominatim instance instead.
 */
export async function geocodeAddress(query) {
  if (!query || query.trim().length < 3) return [];

  const url = `${NOMINATIM_BASE}/search?format=json&addressdetails=0&limit=5&q=${encodeURIComponent(
    query
  )}`;
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`Nominatim geocoding failed (${res.status})`);

  const results = await res.json();
  return results.map((r) => ({
    label: r.display_name,
    lat: parseFloat(r.lat),
    lng: parseFloat(r.lon),
  }));
}

/**
 * Real road-network distance (km) between two {lat, lng} points, via OSRM's
 * public demo server. Returns null if OSRM is unreachable so callers can
 * decide how to degrade (e.g. fall back to straight-line distance) rather
 * than throwing and blocking the whole form submission.
 */
export async function getRoadDistanceKm(source, destination) {
  const url = `${OSRM_BASE}/route/v1/driving/${source.lng},${source.lat};${destination.lng},${destination.lat}?overview=false`;

  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    const meters = data?.routes?.[0]?.distance;
    if (typeof meters !== "number") return null;
    return meters / 1000;
  } catch {
    return null;
  }
}
