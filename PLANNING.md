> **Status:** this was the original scope. The prototype has since moved on:
> data lives in MongoDB (Express API in `server/`), not Firestore; in-app chat,
> ratings, verification and settle-up were added. See `docs/ARCHITECTURE.md`
> for how it works today.

## HumSafar — Locked Scope

**Frontend:** Next.js (React) using the App Router. Styled with Tailwind CSS.

**Hosting:** Vercel, connected directly to this GitHub repo for auto-deploy
on push. (No longer GitHub Pages — Next.js needs a Node-based host/build.)

**Auth:** Firebase Auth with Google Sign-In. Users must sign in before
submitting a ride request — a real trust/safety requirement for a
ride-share app, not decoration. Documented previously as "no auth"; that
is superseded by this decision.

**Map/Geo stack:**
- Leaflet.js (via react-leaflet) + OpenStreetMap tiles for the map
- Nominatim (nominatim.openstreetmap.org) for address geocoding/autocomplete
- OSRM (router.project-osrm.org) for real road-network distance between two points

**Database:** Firebase Firestore (free tier), real-time listeners. Config not
yet available — build against a placeholder config file until a real
Firebase project is provided.

**Pages:**
- `/` — landing page: problem statement, one-line pitch, "Launch App"
  button into the matcher. Reads as a real product landing page, not a
  bare heading.
- `/app` (or similar) — the matcher itself: request form, live map,
  matches, fares.
- Live impact stats (on the landing page or a small dashboard): total
  active requests, total matched groups, total estimated ₹ saved — pulled
  from a real Firestore aggregation query, not hardcoded.

**Core features:**
- Request form: name, gender + "match same gender only" checkbox, role
  (offering a ride / looking to join), mode of travel (walk / two-wheeler /
  shared auto / cab-Rapido-Uber), "flexible on exact pickup point" checkbox,
  source address, destination address, earliest/latest travel time window,
  seats available (only if role = offering)
- Matching engine: groups requests by mode compatibility, gender preference
  compatibility, time-window overlap (default ±30 min tolerance), and
  source/destination proximity (default 1.2km radius, expanded to 2.5km if
  either party flagged "flexible on pickup point"). Implemented as
  framework-agnostic pure functions in `matching.js` (carried over unchanged
  from the vanilla-JS prototype). An offering with unfilled seats and zero
  compatible joiners still surfaces in results with status
  "waiting for riders" rather than being dropped.
- Fare engine: fare = real road-distance (from OSRM) × fixed per-km rate
  (default ₹18/km), split evenly across matched group members; show
  estimated savings vs. traveling solo
- Live map showing all active request pins, color-coded by role
- Cancel-my-request capability (track "my request id" via localStorage since
  this is a real deployed site)
- Real, no seeded/fake data — the app should show an honest empty state
  ("no requests yet") rather than pre-populated dummy entries in production

**Explicitly OUT of scope (do not build):**
- No Google Maps / no paid mapping API
- No ML model of any kind
- No third-party ride-hailing API integration (Uber/Rapido/etc.) — mode of
  travel is self-declared only, no live booking integration
- No in-app payment or booking flow
- No chat feature

**Dependencies (locked):** `next`, `react`, `react-dom`, `tailwindcss`,
`firebase`, `leaflet`, `react-leaflet`. Anything beyond this list requires
asking before adding.
