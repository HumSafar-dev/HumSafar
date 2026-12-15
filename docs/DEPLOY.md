# Deploying HumSafar on Render (free)

Two free Render web services, one for the website and one for the API and chat
(`render.yaml` defines both). The database stays on MongoDB Atlas.
Nothing here is deployed for you: these are the steps you do by hand.

## Free-tier limits: read first

**Render (free web services)**
- **They sleep.** After 15 minutes with no incoming request or chat message, a
  service shuts down. The next visit wakes it, and the first load takes about a
  minute. Open the site once before showing it to anyone.
- **Chat and sleep.** A sleeping API closes every chat connection. A new
  connection wakes it, and the chat reconnects and rejoins on its own. Messages
  are saved in the database, so nothing is lost, but ones sent while you were
  disconnected only show up after a page reload. While people are chatting, the
  service stays awake (chat messages count as activity). Render can also restart
  free services at any time, and every deploy restarts them, so expect brief
  chat reconnects.
- **Background jobs sleep too.** The 10-minute chores (posting usual rides,
  match notifications, expiring old proposals) only run while the API is awake.
  After a long sleep they catch up on the next wake.
- **750 free hours a month, shared.** The allowance is per Render workspace and
  covers both services. Two services running non-stop would need about 1,490
  hours, so staying under depends on them sleeping. A busy month can use it up,
  and Render then suspends free services until the next month.
- No always-on option, no fixed outgoing IP address, no files kept between
  restarts (HumSafar stores nothing on disk).

**MongoDB Atlas M0 (free)**
- Free, no card needed. 512 MB of storage, about 100 operations a second, 500
  connections. Plenty for a prototype. A free cluster that sits unused for a long
  time can be paused by Atlas; resume it from the Atlas dashboard.

## Steps

1. **Put the repo on GitHub and apply the Blueprint.** Push this repo (it
   includes `render.yaml`). In Render: **New → Blueprint**, pick the repo, and
   apply. It creates `humsafar-api` and `humsafar-web` on the free plan and asks
   for the values marked `sync: false`. The Blueprint already sets
   `NODE_ENV=production` and `ALLOW_DEV_AUTH=false` on the API (the server also
   refuses to start if dev auth is on in production).

2. **Set the environment variables** (Render dashboard → each service →
   Environment). Names only here, put your own values in Render, never in the repo.

   `humsafar-api`
   | Name | What to put |
   |---|---|
   | `MONGODB_URI` | Your Atlas connection string |
   | `FIREBASE_SERVICE_ACCOUNT_JSON` | The whole service-account key file, pasted as one value (Firebase console → Project settings → Service accounts → Generate new private key) |
   | `CLIENT_ORIGIN` | The website's address, exactly, e.g. `https://humsafar-web.onrender.com` (no trailing slash or path). Several allowed, comma separated |
   | `ADMIN_EMAILS` | Your email, to reach `/admin` |
   | `VERIFIED_EMAIL_DOMAINS` | Optional extra college email domains |

   `humsafar-web`
   | Name | What to put |
   |---|---|
   | `NEXT_PUBLIC_API_URL` | The API's address, e.g. `https://humsafar-api.onrender.com` |
   | `NEXT_PUBLIC_SOCKET_URL` | Optional. Only if chat is on a different address than the API |

   The two services need each other's address. Render shows the real addresses
   once they exist (the name can get a suffix if it is taken). If the Blueprint
   asks before you know them, enter your best guess, then correct both values
   after the first deploy. `NEXT_PUBLIC_*` values are baked in at build time:
   after changing one, redeploy `humsafar-web` (**Manual Deploy → Deploy latest
   commit**).

3. **Add the website to Firebase.** Firebase console → Authentication →
   Settings → **Authorized domains** → add the website's host without
   `https://`, e.g. `humsafar-web.onrender.com`. Google sign-in fails until you do.

4. **Check Atlas network access.** Atlas → Network Access. Render's free
   services have no fixed IP address, so add `0.0.0.0/0` (allow from anywhere).
   Access is then protected by your database user and password only, so use a
   long password.

5. **Fill the college list** (once, from your own computer, not on Render). With
   your local `server/.env` pointing at Atlas: `cd server`, then
   `npm run import:colleges` to preview and `npm run import:colleges -- --insert`
   to write.

6. **Test after deploy.**
   - Open `https://<api>/health`. It should say `"status":"ok"` and
     `"db":"connected"` (the first call can take a minute while it wakes).
   - Open the website, sign in with Google, set up a profile and pick a college.
   - Open `/admin` with the `ADMIN_EMAILS` account.
   - With two accounts, post matching requests, propose, accept, then chat.
   - If the browser console shows a CORS error, `CLIENT_ORIGIN` doesn't match the
     website's address. If requests go to `localhost`, `NEXT_PUBLIC_API_URL` was
     not set when the site was built: set it and redeploy the website.

7. **Later: the `humsafar.tech` custom domain.**
   - Render → `humsafar-web` → Settings → **Custom Domains** → add `humsafar.tech`
     (and `www.humsafar.tech` if you want it). Add the DNS records Render shows at
     your domain registrar, then wait for Render to verify and issue the
     certificate.
   - Add the new address to the API's `CLIENT_ORIGIN`, comma separated, e.g.
     `https://humsafar-web.onrender.com,https://humsafar.tech`.
   - Add `humsafar.tech` (and `www.humsafar.tech`) to Firebase Authorized domains.
   - Optional: put the API on `api.humsafar.tech` the same way, then update
     `NEXT_PUBLIC_API_URL` and redeploy the website.

## Local development still works

Without any of these variables set, the site talks to `http://localhost:4000` and
the API allows `http://localhost:3000`. See `README.md`.
