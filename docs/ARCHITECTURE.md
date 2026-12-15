# HumSafar architecture

Two programs that talk over HTTP and WebSockets.

```
Browser (Next.js, on Render)                     Server (Express, on Render)
  app/ pages  ──── fetch + Bearer token ────────▶  routes/  ─▶ models/ ─▶ MongoDB Atlas
  components/ ──── Socket.IO (chat) ────────────▶  socket.js
  Firebase Auth (Google sign-in)  ◀── verifies ID token ──  middleware/auth.js (firebase-admin)
```

## Sign-in

The web app signs people in with Firebase (Google). Every API call sends the
Firebase ID token as `Authorization: Bearer <token>` (`lib/api.js`). The server
verifies it with `firebase-admin` (`server/middleware/auth.js`) and finds the
person's profile in MongoDB. The chat uses the same token in the Socket.IO
handshake.

`ALLOW_DEV_AUTH=true` lets scripts pretend to be a user with an `x-dev-uid`
header. It is for local testing only, and the server refuses to start with it
on when `NODE_ENV=production`.

## The core loop

1. **Profile**: name, gender, college, optional UPI id (`POST /api/users/me`).
   The college is picked from a list (see "Colleges" below), not typed.
2. **Verification** (`lib/verification.js`, `middleware/profile.js`): a Google
   account on a college domain (`.edu`, `.edu.in`, `.ac.in`, or
   `VERIFIED_EMAIL_DOMAINS`) is verified at once. Everyone else uploads a photo of
   their college ID and waits for an admin. States: `unverified` (nothing sent),
   `pending`, `verified`, `rejected` (with the admin's reason in
   `verificationNote`; they can upload again). **Until verified, a person can
   browse but not post a request, propose or accept a group.** The server enforces
   it (`requireVerified`, 403 with `code: "not_verified"`); the web app shows a
   banner with a link to the upload box on the profile page, and asks for the photo
   right after first-time profile setup.
   - The photo: the browser shrinks it to about 150-250 KB (and drops hidden data
     such as GPS). The server accepts only real JPEG or PNG files (checked by their
     first bytes) of at most 600 KB. Node can't re-compress images without an extra
     package, so that cap is the protection. It is stored in MongoDB (`IdPhoto`)
     and deleted once an admin decides. It has no public link: only its owner
     (`GET /api/verification/id-photo`) and admins can read it, always with a
     sign-in token, never cached. On the 512 MB Atlas free tier that is about
     2,000 to 3,000 waiting photos in 500 MB, and they are removed after review.
   - Review: `/admin` lists waiting photos oldest first. Approve, or reject with a
     reason (required). The person gets an in-app notification either way.
3. **Request**: a person posts a ride request (offering or joining, mode, date,
   time window, pickup and drop-off). Road distance comes from OSRM in the
   browser. A request can repeat weekly (a "usual ride").
4. **Matches**: `GET /api/matches` runs the matching engine over all open
   requests and returns, for each of my requests, a possible group.
5. **Propose / accept**: `POST /api/groups/propose` turns a match into a
   proposal. Everyone else accepts or declines. When all accept, the group is
   **confirmed**. A decline removes that person (and they are never matched
   with those people again). Unanswered proposals expire after 12 hours.
6. **Chat**: opens when the group is confirmed (Socket.IO, one room per group).
7. **Ride**: any member marks the ride done once it has started (or a
   background job does, six hours after the window). Chat closes.
8. **After**: ratings, report/block, fare split and settle-up.

## Matching (`server/matching/`)

`matching.js` is pure: no database, no network. `computeGroups(requests)` takes
plain request objects and returns `{ groups, waiting, unmatched }`. Rules:
same date and mode, gender preference (both ways, and between joiners), time
windows within 30 minutes of each other, pickups within 1.2 km (2.5 km if
either person is flexible), drop-offs within the same radius. `two_wheeler`
takes one joiner, other modes up to three (and no more than the seats on
offer). A driver nobody matches is `waiting`. `matching.test.js` has the tests
(`cd server && npm test`).

`lib/matchPool.js` is the thin layer that loads open requests from MongoDB,
adds block lists, and calls the engine.

## Time

A ride's date and time are plain strings ("2026-12-15", "16:12") that always
mean Indian Standard Time. Every place that turns them into a moment, or
compares them with "now" (completing a ride, auto-closing old rides, posting
usual rides, hiding past dates), goes through `server/lib/time.js` (`istDate`,
`hasStarted`, `todayIST`, `addDays`), which writes the `+05:30` offset
explicitly. The server's own timezone (Render is UTC) is never used.

The browser follows the same rule in `lib/dates.js`: the ride form starts on
today in IST (tomorrow only if there is no time left today, or if the window
the person types has already passed), the date travels as the same
"YYYY-MM-DD" string to the API and database, and cards show it with
`formatDate`, which reads the string and never the device clock or zone. The
server also refuses a request for today whose window has already ended.
`npm test` in the project root checks this, including that the date shown
matches the date sent under four device timezones.
`lib/time.tz.test.js` runs the same checks under UTC, Asia/Kolkata,
America/Los_Angeles and Pacific/Auckland with a fixed "now", including a window
that just started and the minutes around midnight IST.

## Admins

Only the emails in `ADMIN_EMAILS` are admins. An empty or missing list means
nobody is. Every `/api/admin` route sits behind one gate
(`middleware/admin.js`: `requireAdmin`), which also needs the sign-in email to be
verified; tests check that no admin route is registered outside it. On the web,
the admin link is only shown to admins, and `/admin` shows a plain "not allowed"
page to everyone else without requesting any admin data.

### Audit trail

Every admin action writes one line to the `auditlogs` collection (`lib/audit.js`):
approving or rejecting a student ID (with the reason), suspending or lifting a
suspension, marking a report reviewed or reopened, and approving, merging or
rejecting a college. Automatic suspensions are logged as "automatically". A line
holds the admin's sign-in uid, the action, and the target by id (a college by
name, since merging removes it, plus a short note); people's names are looked up
when the log is shown, so a deleted account reads "Deleted user". It is shown at
the bottom of `/admin` (`GET /api/admin/audit`, latest 100) and can't be edited
from the app. A failed log write never undoes the action itself.

### Safety reports and suspension

A rider reports someone from the group page (`POST /api/safety/report`). It is
stored in the `reports` collection: reporter, reported person, optional group,
reason, details, `status` (`open` or `reviewed`), `reviewedAt` / `reviewedBy`
(the admin's sign-in uid), and `reporterNotified`. A report with no `status`
stored (made before the field existed) counts as open everywhere: queries use
`status != "reviewed"` (`OPEN` in `lib/reports.js`).

The rules live in one file, `server/lib/safetyRules.js`, as named constants and
pure functions (`AUTO_SUSPEND_REPORTERS = 5`, `AUTO_SUSPEND_WINDOW_DAYS = 30`,
`SUSPENSION_DAYS = 7`, `IMMEDIATE_REASONS`, `REPORTERS_TO_SHOW_OTHER_REASONS = 2`).

- You can't have two open reports against the same person (409 with a friendly
  message). Once an admin marks it reviewed you can report them again.
- If `groupId` is sent, both people must be in that group (400 otherwise).
- **What admins see.** Harassment, unsafe and fake_profile reports show at once.
  Spam, no_show and other are saved but hidden until the same person has been
  reported by 2 or more different people; then all of that person's reports
  show. The list, the open-count badge and the admin notification all follow this
  (`visibleReportsFilter`). A person reported by 2+ different people is
  highlighted on the card.
- Every admin gets an in-app notification for a visible report (it links to
  `/admin#reports`). It names the two people and the reason, never the details.
  Nothing is emailed: the server has no mail sending.
- **Thank-you.** The first time an admin marks a report reviewed, the reporter
  gets "We looked at your report. Thank you for telling us." It never says what
  was decided, and is not sent again after reopen and re-review.
- Admin routes (all behind `requireAdmin`): `GET /api/admin/reports` (open first,
  newest first; both names and emails, the ride's date and window, the person's
  total reports and how many different people reported them),
  `GET /api/admin/reports/summary` (open count for the badge),
  `PATCH /api/admin/reports/:id` with `{status}`, and
  `POST /api/admin/users/:userId/suspend` and `.../lift-suspension`.
- The group page only opens for members of that group, so the admin page shows
  the ride as text (date, window, status, short group id) rather than a link.

**Suspension** (`lib/suspension.js`, `middleware/profile.js`). `User.suspendedUntil`,
`suspendedAt`, `suspendedReason`, `suspendedBy` (an admin's uid, or `"auto"`).
Until the date passes the person can sign in and browse, but posting a request,
proposing and accepting a group return 403 with `code: "suspended"` and a message
with the end date in IST (`requireNotSuspended`, next to `requireVerified`). There
is no job: the date is simply compared with now. Suspending someone takes them
out of their proposed and confirmed groups the way leaving does, cancels their
open requests, skips their usual rides and keeps them out of matching, and tells
them in-app (never who reported them). An admin can suspend (7 days) or lift it
from the report card; admins can't be suspended. **Auto-suspend:** when 5 different
people have reported someone within 30 days (any reason, hidden or not), they are
suspended for 7 days. Someone already suspended is not suspended again or
extended, and after it ends only reports made after it began count, so one pile of
reports causes one suspension.

`npm run test:db` (in `server/`) runs the end-to-end tests of all this on a
throwaway `hs_scratch_*` database. They aren't part of `npm test`.

## Robustness (`server/lib/http.js`, `server/lib/rateLimit.js`)

- **Bodies:** JSON is limited to 100 KB everywhere except `/api/verification`
  (3 MB, for ID photos). Too big gives 413 and bad JSON gives 400, both as JSON.
- **Errors:** anything thrown in a route ends in one handler that answers a plain
  JSON 500 and logs the real error (path only, never the query or the body).
  Unknown `/api` paths get a JSON 404. `unhandledRejection` and
  `uncaughtException` are logged instead of stopping the server.
- **Headers:** `nosniff`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`
  (plus HSTS in production), and no `X-Powered-By`. The web app sets its own in
  `next.config.mjs`.
- **Rate limits** (in memory, per signed-in person, reset when the server
  restarts; written by hand, no package): 600 requests a minute per address on
  `/api`; per hour 20 ride requests, 10 reports, 30 blocks, 30 proposals, 10 SOS
  and 10 ID-photo uploads. Too many gives 429 with `Retry-After`. Chat has its own
  limit (15 messages in 10 seconds).
- **Logging:** one line per request (method, path, status, ms). The health check
  is skipped.
- **Limits and indexes:** name 100, UPI id 60, address labels 300 characters.
  Lists are capped (requests 100, groups 100, matches 50, usual rides 50).
  Indexes on `RideRequest(user, status, createdAt)`, `User.email` and
  `Notification(user, createdAt)`.

## Screens and basics (`app/`, `components/`)

- **Titles.** Each page has its own tab title (`metadata` in a small `layout.js`
  per route, joined with "| HumSafar" by the template in `app/layout.js`).
- **404 and errors.** `app/not-found.js` is the 404 page and `app/error.js` is
  shown if a page breaks while drawing (with "Try again").
- **Sleeping server.** The free host sleeps after 15 minutes. `lib/api.js` sends
  every request through `lib/slowWatch.js`; if one waits more than 4 seconds, a
  yellow "The server is waking up" strip (`components/ColdStartNotice.js`) shows
  until it answers.
- **Accessibility.** Labels are tied to their inputs (`BrutalInput`,
  `BrutalSelect`, the address box), and every control gets a blue outline when
  reached by keyboard (`app/globals.css`).
- **Web headers.** `next.config.mjs` sets nosniff, frame, referrer and
  permissions headers. There is no Content-Security-Policy yet: Google sign-in,
  the map tiles and the fonts need an allow-list worked out first.

## Consent and deleting an account

- **Consent.** The sign-up form has a required "I agree to the Terms and the
  Privacy Policy" box, and `POST /api/users/me` refuses to create an account
  without `acceptTerms: true`. The version agreed to is stored
  (`consentAt`, `consentVersion`; the current version is `lib/consent.js`).
  People who signed up earlier, or after the version is bumped, see a banner
  with an "I agree" button (`POST /api/users/me/consent`); it doesn't block them.
  The pages are `/privacy` and `/terms`. Set `NEXT_PUBLIC_CONTACT_EMAIL` when
  building the web app to show a contact address on both.
- **Deleting an account** (`DELETE /api/users/me` with `{"confirm": "DELETE"}`,
  3 per hour; the button is on the profile page; `lib/accountDeletion.js`).
  The account record stays as an empty shell ("Deleted user", no email, no
  sign-in id, no college or UPI id) because other people's finished rides point
  at it. Removed: ID photo, notifications, usual rides, chat messages, ratings
  about the person, blocks, and every request that isn't part of someone else's
  ride. They are taken out of any ride that hasn't happened yet, the way leaving
  works. Kept but made vague: their requests inside rides other people took part
  in (street cut off, points snapped to the ~550 m grid, as strangers already
  saw them). Kept without any name or email: reports they filed or received, so a
  complaint can't be erased by deleting the account. The Firebase sign-in account
  is deleted too (skipped under dev auth).

## Privacy

- Until a group is confirmed, other people see first names only, pickup and
  drop-off snapped to a ~550 m grid, and the address cut down to the wider
  area (`lib/privacy.js`). Your own request is always exact.
- After confirmation, group members see full names and exact places.
- Phone numbers are rejected in chat (`lib/chatRules.js`). Note: a UPI id can
  contain a phone number. It is shown only to the people who need to pay that
  driver, after confirmation.
- Blocking someone hides their chat messages from you, stops matches in both
  directions, and removes you from any shared upcoming ride.

## Colleges

- `College` (`server/models/College.js`) is either `approved` (imported from
  OpenStreetMap, or checked by an admin) or `pending` (suggested by a person).
  `normalizedName` (lowercase, no punctuation) is unique, so two spellings of
  one college can't both exist. `User.collegeRef` points at it. The old
  free-text `User.college` stays and mirrors the chosen name.
- `GET /api/colleges?q=` searches approved colleges plus your own pending one.
  `POST /api/colleges` adds a pending college, or returns the existing one when
  the name matches or a very similar name is within 300 m
  (`lib/college.js`, tested). Five new colleges per person per day.
  It works before a profile exists, so first-time setup can use it; who added
  a college is matched by Firebase uid.
- The web picker (`components/CollegePicker.js`) searches as you type. "My
  college isn't listed" uses the same Nominatim search as addresses, then asks
  to confirm before adding.
- Admins handle pending colleges on `/admin`: approve, merge into another
  college (moves people over, deletes the duplicate) or reject (clears it from
  profiles). People get an in-app notification.
- `server/scripts/importColleges.js` (`npm run import:colleges`) fills the list
  from `server/scripts/gujarat-colleges*.csv` (name, city, category). Each row is
  located with Nominatim (1 request a second, results cached in
  `scripts/.geocode-cache.json`); if the name isn't found the city centre is used
  and the row is flagged approximate; if the city isn't found the row is skipped.
  It previews by default, `--insert` writes (as approved, `addedByUid: "import"`),
  and it skips names that already exist. The category isn't stored.
  `seedColleges.js` (Overpass) is the older way to fill the list.
- Like names, a person's college is shown to others only once a group is
  confirmed.

## Money

`lib/fare.js`: fare = road distance x a per-km rate for the mode (cab 18,
shared auto 12, two-wheeler 6, walking 0), split evenly across the group and
rounded up. Settle-up is a UPI deep link plus "I've paid" and "received"
buttons. No payment provider is involved.

## Background jobs (`server/jobs/maintenance.js`)

Every 10 minutes: post requests for usual rides (today and tomorrow, once per
day), notify people once when a possible group appears, expire stale proposals,
close old confirmed rides. Everything is idempotent, so running twice is safe.

## Where things live

```
app/                  pages: /, /find-ride, /my-rides, /groups/[id], /profile, /admin
components/           brutalist UI (brutal/, ui/) and feature components
lib/                  api client, auth context, geo (Nominatim, OSRM), small helpers
server/server.js      Express + Socket.IO setup, CORS, routes
server/routes/        one file per area (users, rides, matches, groups, safety, ...)
server/models/        Mongoose models
server/lib/           views (what the API may show), privacy, fare, chat rules, ...
server/matching/      the pure matching engine and its tests
server/jobs/          background chores
server/scripts/       one-off scripts (importColleges.js, seedColleges.js)
```

## Environment variables

See `server/.env.example` and `.env.example` (web app). The API reads
`CLIENT_ORIGIN` (allowed website addresses, for CORS and Socket.IO) and
`FIREBASE_SERVICE_ACCOUNT_JSON` (used when `server/firebase-service-account.json`
isn't there). The web app reads `NEXT_PUBLIC_API_URL` and, optionally,
`NEXT_PUBLIC_SOCKET_URL`. Deployment: `render.yaml` and `docs/DEPLOY.md`.
