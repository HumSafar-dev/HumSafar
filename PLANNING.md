## HumSafar — Locked Scope

**Frontend:** Single-page vanilla JS app (no framework), plain HTML/CSS/JS.

**Map/Geo stack:**
- Leaflet.js + OpenStreetMap tiles for the map
- Nominatim (nominatim.openstreetmap.org) for address geocoding/autocomplete
- OSRM (router.project-osrm.org) for real road-network distance between two points

**Database:** Firebase Firestore (free tier), real-time listeners. Config not
yet available — build against a placeholder config file (see Step 5).

**Core features:**
- Request form: name, gender + "match same gender only" checkbox, role
  (offering a ride / looking to join), mode of travel (walk / two-wheeler /
  shared auto / cab-Rapido-Uber), "flexible on exact pickup point" checkbox,
  source address, destination address, earliest/latest travel time window,
  seats available (only if role = offering)
- Matching engine: groups requests by mode compatibility, gender preference
  compatibility, time-window overlap (default ±30 min tolerance), and
  source/destination proximity (default 1.2km radius, expanded to 2.5km if
  either party flagged "flexible on pickup point")
- Fare engine: fare = real road-distance (from OSRM) × fixed per-km rate
  (default ₹18/km), split evenly across matched group members; show
  estimated savings vs. traveling solo
- Live map showing all active request pins, color-coded by role
- Cancel-my-request capability (track "my request id" via localStorage since
  this is a real deployed site, not a throwaway demo)
- Real, no seeded/fake data — the app should show an honest empty state
  ("no requests yet") rather than pre-populated dummy entries in production

**Explicitly OUT of scope (do not build):**
- No Google Maps / no paid mapping API
- No ML model of any kind
- No third-party ride-hailing API integration (Uber/Rapido/etc.) — mode of
  travel is self-declared only, no live booking integration
- No in-app payment or booking flow
- No chat feature
- No user authentication (documented as a known limitation / future scope)
