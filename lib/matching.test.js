// Plain-JS test harness for matching.js — no framework, run with: node matching.test.js
const { matchRequests } = require("./matching.js");

// Reference point: roughly VNSGU / Surat area. All coords are close together
// on purpose except where a test needs a "too far" case.
const BASE = { lat: 21.1702, lng: 72.8311 };
const NEAR = { lat: 21.1755, lng: 72.8347 }; // ~0.7km from BASE
const FAR = { lat: 21.2500, lng: 72.9200 };  // ~12km from BASE — outside even flexible radius

const DEST_BASE = { lat: 21.1959, lng: 72.7933 };
const DEST_NEAR = { lat: 21.2005, lng: 72.7970 }; // ~0.7km from DEST_BASE

const requests = [
  // 1. Offering driver, two-wheeler, 2 seats — anchor for a clean match
  {
    id: "r1",
    name: "Amit",
    gender: "M",
    sameGenderOnly: false,
    role: "offering",
    mode: "two-wheeler",
    flexiblePickup: false,
    source: BASE,
    destination: DEST_BASE,
    earliestTime: 540, // 9:00
    latestTime: 570, // 9:30
    seats: 2,
  },
  // 2. Clean match candidate — same mode, close, overlapping time, no gender restriction
  {
    id: "r2",
    name: "Riya",
    gender: "F",
    sameGenderOnly: false,
    role: "joining",
    mode: "two-wheeler",
    flexiblePickup: false,
    source: NEAR,
    destination: DEST_NEAR,
    earliestTime: 545,
    latestTime: 575,
    seats: null,
  },
  // 3. Gender-mismatch exclusion — driver has no sameGenderOnly, but this joiner requires same gender only
  {
    id: "r3",
    name: "Sneha",
    gender: "F",
    sameGenderOnly: true, // requires match to be female; r1 is male -> excluded
    role: "joining",
    mode: "two-wheeler",
    flexiblePickup: false,
    source: NEAR,
    destination: DEST_NEAR,
    earliestTime: 545,
    latestTime: 575,
    seats: null,
  },
  // 4. Time-window-too-far-apart exclusion — same location/mode, but travels 2 hours later
  {
    id: "r4",
    name: "Karan",
    gender: "M",
    sameGenderOnly: false,
    role: "joining",
    mode: "two-wheeler",
    flexiblePickup: false,
    source: NEAR,
    destination: DEST_NEAR,
    earliestTime: 720, // 12:00 — way outside r1's 9:00-9:30 +-30min window
    latestTime: 750,
    seats: null,
  },
  // 5. Too-far-apart-geographically exclusion — same mode/time, but source is 12km away
  {
    id: "r5",
    name: "Divya",
    gender: "F",
    sameGenderOnly: false,
    role: "joining",
    mode: "two-wheeler",
    flexiblePickup: false,
    source: FAR,
    destination: DEST_BASE,
    earliestTime: 545,
    latestTime: 575,
    seats: null,
  },
  // 6 & 7. Second offering driver (shared-auto, 3 seats) matched with multiple joiners up to capacity
  {
    id: "r6",
    name: "Rohit",
    gender: "M",
    sameGenderOnly: false,
    role: "offering",
    mode: "shared-auto",
    flexiblePickup: false,
    source: BASE,
    destination: DEST_BASE,
    earliestTime: 600, // 10:00
    latestTime: 620,
    seats: 3,
  },
  {
    id: "r7",
    name: "Priya",
    gender: "F",
    sameGenderOnly: false,
    role: "joining",
    mode: "shared-auto",
    flexiblePickup: false,
    source: NEAR,
    destination: DEST_NEAR,
    earliestTime: 605,
    latestTime: 625,
    seats: null,
  },
  {
    id: "r8",
    name: "Manav",
    gender: "M",
    sameGenderOnly: false,
    role: "joining",
    mode: "shared-auto",
    flexiblePickup: false,
    source: NEAR,
    destination: DEST_NEAR,
    earliestTime: 605,
    latestTime: 625,
    seats: null,
  },
  // 9. Third joiner for r6 -> should fill the 3rd seat (capacity test)
  {
    id: "r9",
    name: "Foram",
    gender: "F",
    sameGenderOnly: false,
    role: "joining",
    mode: "shared-auto",
    flexiblePickup: false,
    source: NEAR,
    destination: DEST_NEAR,
    earliestTime: 605,
    latestTime: 625,
    seats: null,
  },
  // 10. Unmatched leftover — walk mode, no compatible offering exists for "walk"
  {
    id: "r10",
    name: "Nikita",
    gender: "F",
    sameGenderOnly: false,
    role: "joining",
    mode: "walk",
    flexiblePickup: false,
    source: BASE,
    destination: DEST_BASE,
    earliestTime: 540,
    latestTime: 570,
    seats: null,
  },
  // 11. Offering with unfilled seats and zero compatible joiners — should appear
  // in results as its own entry with status "waiting for riders", not be dropped.
  {
    id: "r11",
    name: "Yash",
    gender: "M",
    sameGenderOnly: false,
    role: "offering",
    mode: "cab", // unique mode — no joiner in this dataset uses "cab"
    flexiblePickup: false,
    source: BASE,
    destination: DEST_BASE,
    earliestTime: 480,
    latestTime: 510,
    seats: 4,
  },
];

function assert(condition, message) {
  if (condition) {
    console.log(`PASS: ${message}`);
  } else {
    console.error(`FAIL: ${message}`);
  }
}

const result = matchRequests(requests);
console.log("\n--- Groups ---");
result.groups.forEach((g) => {
  console.log(
    `Offering ${g.offering.id} (${g.offering.name}, ${g.offering.mode}, ${g.offering.seats} seats) <- joiners: ${g.joiners
      .map((j) => `${j.id}(${j.name})`)
      .join(", ")}`
  );
});
console.log("\n--- Unmatched ---");
console.log(result.unmatched.map((r) => `${r.id}(${r.name})`).join(", "));

console.log("\n--- Assertions ---");

// Clean match: r2 should be grouped with r1
const group1 = result.groups.find((g) => g.offering.id === "r1");
assert(!!group1, "r1 (offering) forms a group");
assert(
  !!group1 && group1.joiners.some((j) => j.id === "r2"),
  "r2 cleanly matches with r1 (same mode, close proximity, overlapping time, gender ok)"
);

// Gender mismatch exclusion: r3 should NOT be in r1's group, should be unmatched
assert(
  !!group1 && !group1.joiners.some((j) => j.id === "r3"),
  "r3 excluded from r1's group due to gender mismatch (r3 requires same-gender only)"
);
assert(
  result.unmatched.some((r) => r.id === "r3"),
  "r3 ends up unmatched due to gender restriction"
);

// Time window exclusion: r4 should not match r1
assert(
  !!group1 && !group1.joiners.some((j) => j.id === "r4"),
  "r4 excluded from r1's group due to time window too far apart"
);
assert(
  result.unmatched.some((r) => r.id === "r4"),
  "r4 ends up unmatched due to time window mismatch"
);

// Geographic exclusion: r5 should not match r1
assert(
  !!group1 && !group1.joiners.some((j) => j.id === "r5"),
  "r5 excluded from r1's group due to distance beyond proximity radius"
);
assert(
  result.unmatched.some((r) => r.id === "r5"),
  "r5 ends up unmatched due to geographic distance"
);

// Seat capacity: r6 (3 seats) should match all of r7, r8, r9 (exactly 3 joiners, 3 seats)
const group2 = result.groups.find((g) => g.offering.id === "r6");
assert(!!group2, "r6 (offering, 3 seats) forms a group");
assert(
  !!group2 && group2.joiners.length === 3,
  "r6 fills all 3 seats with joiners r7, r8, r9"
);
assert(
  !!group2 &&
    ["r7", "r8", "r9"].every((id) => group2.joiners.some((j) => j.id === id)),
  "r6's group contains exactly r7, r8, and r9"
);

// Unmatched leftover: r10 (walk mode) has no compatible offering
assert(
  result.unmatched.some((r) => r.id === "r10"),
  "r10 (walk mode, no offering exists) ends up unmatched"
);

// Waiting-for-riders: r11 (offering, unfilled seats, zero compatible joiners)
// must appear in results with status "waiting for riders", not be dropped.
const r11Result = result.unmatched.find((r) => r.id === "r11");
assert(!!r11Result, "r11 (offering with no compatible joiners) is not silently dropped");
assert(
  !!r11Result && r11Result.status === "waiting for riders",
  "r11 is tagged with status 'waiting for riders'"
);

console.log("\nDone.");
