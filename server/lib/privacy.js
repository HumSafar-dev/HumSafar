// Until a group is confirmed, other people only see an approximate location.
// Coordinates are snapped to a 0.005 degree grid (about 550 m), and the street
// address is cut down to the wider area.

const GRID = 0.005;

export function approxPoint({ lat, lng }) {
    const snap = (v) => Math.round(v / GRID) * GRID;
    return { lat: +snap(lat).toFixed(4), lng: +snap(lng).toFixed(4) };
}

// "Plot 4, Some Road, Adajan, Surat, Gujarat, 395009, India"
//   -> "Adajan, Surat, Gujarat, 395009, India"
export function approxLabel(label = "") {
    const parts = label.split(",").map((p) => p.trim()).filter(Boolean);
    if (parts.length >= 5) return parts.slice(2).join(", ");
    if (parts.length >= 3) return parts.slice(1).join(", ");
    return parts.join(", ");
}

export function firstName(name = "") {
    return name.trim().split(/\s+/)[0] || "Student";
}
