export const MODES = [
  { value: "walk", label: "Walk" },
  { value: "two_wheeler", label: "Two-wheeler" },
  { value: "shared_auto", label: "Shared auto" },
  { value: "cab", label: "Cab (Rapido / Uber)" },
];

export const MODE_LABELS = Object.fromEntries(MODES.map((m) => [m.value, m.label.toLowerCase()]));

export function formatDate(yyyyMmDd) {
  const d = new Date(`${yyyyMmDd}T12:00:00`);
  return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

export function tomorrow() {
  const d = new Date(Date.now() + 86400000);
  return d.toLocaleDateString("sv-SE"); // yyyy-mm-dd in local time
}
