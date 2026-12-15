# What HumSafar still lacks (audit)

**Status after Phase 2:** items 1 to 7, 10, 14 to 22 and 26 are built (see the end of this file). The rest are left for you to choose.

Written by reading the whole repo (web, server, docs, `render.yaml`, tests).
"Dependency / paid" says whether the fix needs a new package or a paid service.
Items marked **(P1)** are built in Phase 1 (suspension and report rules),
**(P2)** are small items built in Phase 2, and the rest are left for you to choose.

## Ranked list

| # | Missing | Why it matters | Effort | Dependency / paid |
|---|---------|----------------|--------|-------------------|
| 1 | **Suspension**: nothing happens to someone who is reported again and again. **(P1)** | Reports are pointless without a consequence. | medium | none |
| 2 | **Delete my account and data**. No route and no button. **(P2)** | DPDP Act: people can ask for their data to be erased. Right now it can only be done by hand in Atlas. | small | none (firebase-admin is already installed) |
| 3 | **Privacy policy, terms, consent at sign-up**. None exist. **(P2)** | DPDP Act needs notice and consent. You store names, emails, ID photos and live locations. (A lawyer should read the final text.) | small | none |
| 4 | **Rate limiting on HTTP routes**. Only chat (15 messages / 10 s per connection) and "add a college" (5 / day) are limited. **(P2)** | Anyone signed in can post requests, reports or proposals in a loop and flood other people's notifications and the free database. | small | none (written by hand, in memory) |
| 5 | **See and undo blocks**. The routes `GET /safety/blocked` and `DELETE /safety/block/:id` exist, but no screen uses them. **(P2)** | A mistaken block can never be undone by the person. | small | none |
| 6 | **Server must never crash on a bad request**. Express 5 forwards async errors, so a thrown error answers 500 and does not crash the server. But there is no JSON error handler (a bad JSON body or a body that is too large gets an HTML error page), no `unhandledRejection` handler, and error text from Mongoose is sent to the client. **(P2)** | One stray rejection in a job can stop the free server. | small | none |
| 7 | **Admin audit trail**. Approve, reject, merge and (new) suspend change things but record nothing about who did it. **(P2)** | You can't answer "who suspended this person and why". | small | none |
| 8 | **Emergency contact and "I'm safe" check-in**. SOS shares a location link with the group and offers a `tel:112` button. There is no trusted contact outside the app, and no check-in after a ride. | The people most able to help during a bad ride are not in the app. Texting a contact needs SMS. | medium | SMS needs a paid or limited service. A `tel:` / WhatsApp share link needs nothing |
| 9 | **Reach people outside the app**. Notifications are in-app only (a badge on "my rides"). Nobody is told about a proposal, a suspension or an SOS unless they open the site. | On a free host that sleeps, riders miss proposals and the 6-hour auto-close surprises people. | medium | email (Resend free tier, needs an API key and your approval) or web push (a dependency) |
| 10 | **Notification list**. It lives at the bottom of "my rides", is cut at 50, cannot be cleared, and all are marked read just by opening the page. | Hard to find, hard to tidy. | small | none |
| 11 | **Edit a request**. You can only cancel (and only while it is open). Group members can leave, but nobody can correct a time. | A typo means cancel and retype, and a cancel after a proposal needs leaving the group. | medium | none |
| 12 | **No-show handling**. The only route is a report with the reason "no show". Nothing tracks reliability or warns the group. | The biggest everyday complaint in carpooling. | medium | none |
| 13 | **Rating abuse**. Any member can complete a ride once its start time has passed, and two friends can create a group and rate each other 5 stars. | Ratings drive trust. | medium | none |
| 14 | **Security headers**. The API sets no `nosniff`, referrer or frame headers (except on photos) and still sends `X-Powered-By`. The web app has no `headers()` in `next.config.mjs`. **(P2)** | Cheap hardening. | small | none (helmet not needed) |
| 15 | **Body size limit**. One global 3 MB JSON limit on every route (only the ID photo needs it). **(P2)** | A 3 MB body to any route is wasted memory on a 512 MB host. | small | none |
| 16 | **Input length limits**. Chat (500), ratings (300), reports (1000), colleges (120/80) are limited. Profile name, UPI id and the address labels on requests are not. **(P2)** | Very long strings go straight into the database and into other people's screens. | small | none |
| 17 | **Missing database indexes**. `RideRequest.user` (used by "my requests" and the match pool), `User.email` (admin notifications), `Notification.user + read`. **(P2)** | Slower queries as data grows. | small | none |
| 18 | **Unbounded lists**. `/rides/mine`, `/groups`, `/matches` have no limit. Notifications and reports are capped but have no paging. **(P2)** | One heavy user can make a slow page. | small | none |
| 19 | **404 page, error page, page titles**. Next's default 404 is shown. There is no `error.js`. Every page has the same tab title "HumSafar". **(P2)** | Looks broken when something fails, and tabs are indistinguishable. | small | none |
| 20 | **Cold-start message**. The free API sleeps after 15 minutes and takes about 30 s to wake. The site just says "loading…" or an error. **(P2)** | First visitor thinks it is broken. | small | none (a keep-alive needs an outside pinger such as UptimeRobot's free plan, set up by you) |
| 21 | **Accessibility basics**. Labels are not tied to their inputs (no `htmlFor`/`id`), and inputs have `outline-none` with no visible focus style. **(P2)** | Keyboard and screen-reader users can't tell where they are. | small | none |
| 22 | **Request logging**. Only `console.log` at start-up and on a few errors. No per-request line, so a user's "it failed" can't be traced. **(P2, a small middleware that logs method, path, status and time, never bodies or emails)** | Debugging on Render. | small | none |
| 23 | **Backups**. Atlas M0 (free) has no automatic backups. | One bad script or a deleted cluster loses everything. | small, done by you | none: run `mongodump` now and then, or move up a plan (paid) |
| 24 | **Error monitoring**. None. | You only learn about errors from users. | medium | Sentry (free tier, a dependency and an account) |
| 25 | **Tests**. Server: 76 tests (matching, times, gates, reports, DB end-to-end on request). Root: 7 (dates). No component tests, no CI. | Regressions in screens go unnoticed. | medium | a test runner for the browser side (dependency) |
| 26 | **Stale docs**. `docs/ARCHITECTURE.md` still draws the web app on "Vercel" (it is on Render) and `PLANNING.md` is marked as old scope. | Confusing for the next person. | small | none |

## What already exists, by area

**Account and data**
- Edit profile: yes (name, gender, college, UPI id). Cancel a request: yes, but only while it is `open`. Stop a usual ride: yes.
- Delete account: no. Privacy policy / terms / consent: no.

**Safety**
- SOS (shares a map link in the chat and notifies the group, plus a `tel:112` button): yes.
- Report and block: yes. A block also removes you from shared rides. No screen to list or undo blocks.
- Emergency contact, check-in: no. Suspension: no (Phase 1).
- ID verification with an admin queue: yes. The chat blocks phone numbers.

**Rides**
- Cancel an open request: yes. Edit: no.
- Leaving a group: yes. If the driver leaves, or fewer than two riders remain, the group is cancelled and the others go back to the pool with the leaver excluded.
- Complete a ride: yes (after the start time). Auto-closed six hours after the window ends.
- Ratings: one per pair per group, only after completion.
- No-show handling: no.

**Notifications**
- In-app only, with a count on "my rides". No email, push or SMS.

**Security and robustness**
- Every route needs a Firebase token, except `/health` and `/api/stats`. CORS is an allowlist (`CLIENT_ORIGIN`). Admin routes sit behind one gate. Dev auth is refused in production. Secrets are read from the environment and `.env*` is ignored by git.
- Validation: ride and report routes validate fields. Others rely on Mongoose enums and types.
- Rate limiting: chat and college adds only. Security headers: only on photos.
- Pagination: caps (50 to 300) but no paging.

**Operations**
- `/health` and `/api/health`: yes. `render.yaml` and `docs/DEPLOY.md`: yes.
- Logging: minimal. Backups, monitoring, audit trail: none.

**UX**
- Loading states are a plain "loading…" line. Most lists have an empty state. Pages work at 320 px and above.
- 404 page: default. Page titles: one title for the whole site.

**Tests, lint, docs**
- Server tests 76 (+1 opt-in end-to-end test, `npm run test:db`), root tests 7, lint clean, build clean.
- Docs: `ARCHITECTURE.md`, `DEPLOY.md`, `README.md` are current except the hosting line noted above.

## Status after Phase 2

**Built in Phase 1:** #1 suspension (admin button, automatic at 5 different reporters in 30 days, ends by itself), the
report-visibility rules, the thank-you to reporters.

**Built in Phase 2 (small, no dependency, no paid service):**
#2 delete my account and data, #3 privacy policy, terms and sign-up consent, #4 rate limits, #5 see and undo blocks,
#6 JSON errors and crash guards, #7 admin audit trail, #10 clear and show all notifications, #14 security headers (API and web),
#15 body size limits, #16 field length limits, #17 indexes, #18 list caps, #19 404 and error pages and page titles,
#20 "server is waking up" notice, #21 labelled inputs and focus outline, #22 request log, #26 stale hosting line.

**Not built, for you to choose (ranked):**

| # | Item | Effort | Needs |
|---|------|--------|-------|
| 9 | Reach people outside the app (email for proposals, suspensions, SOS) | medium | Resend free tier (API key, your approval) or a web-push package |
| 8 | Emergency contact and "I'm safe" check-in | medium | an SMS service for real texts (paid or limited); a `tel:` or WhatsApp share link needs nothing |
| 12 | No-show handling (mark a no-show, warn the group, count it) | medium | nothing |
| 11 | Edit a ride request (not just cancel) | medium | nothing |
| 13 | Rating abuse (only rate people you shared a confirmed ride with, limit mutual 5-star pairs) | medium | nothing |
| 24 | Error monitoring | medium | Sentry (free tier, a package and an account) |
| 25 | Screen tests and CI | medium | a browser test runner (package) |
| 23 | Backups of the free Atlas database | small, by you | none: run `mongodump` now and then, or pay for a plan |
| - | A Content-Security-Policy for the web app | medium | nothing, but needs careful testing with Google sign-in, map tiles and fonts |
| - | Keep the free server awake | small, by you | an outside pinger such as UptimeRobot's free plan, pointed at `/health` |
