export const MODES = [
  { value: "walk", label: "Walk" },
  { value: "two_wheeler", label: "Two-wheeler" },
  { value: "shared_auto", label: "Shared auto" },
  { value: "cab", label: "Cab (Rapido / Uber)" },
];

export const MODE_LABELS = Object.fromEntries(MODES.map((m) => [m.value, m.label.toLowerCase()]));

// Dates are IST strings; see lib/dates.js.
export { formatDate } from "./dates";
