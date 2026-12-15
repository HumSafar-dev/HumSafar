# HumSafar

Ride-matching for college students: share a ride with people heading the same
way, split the fare. A working prototype.

- `app/`, `components/`, `lib/`: Next.js web app (flat meme-brutalist design)
- `server/`: Express + MongoDB API, Socket.IO chat, matching engine
- `docs/ARCHITECTURE.md`: how the pieces fit together
- `docs/DEPLOY.md`: free deploy on Render (steps you do by hand, free-tier limits)

## Run it locally

You need Node 20+, a MongoDB Atlas database and a Firebase project (Google
sign-in enabled).

```bash
# API
cd server
cp .env.example .env        # fill in MONGODB_URI; add firebase-service-account.json
npm install
npm run dev                 # http://localhost:4000
npm test                    # matching engine and helper tests
npm run test:db             # end-to-end tests on a throwaway hs_scratch_* database (uses MONGODB_URI)
npm run import:colleges     # preview the CSV college import; add -- --insert to write it
npm run seed:colleges       # older OpenStreetMap import (replaced by import:colleges)

# Web app (in a second terminal, from the repo root)
cp .env.example .env.local
npm install
npm run dev                 # http://localhost:3000
```

Firebase web config lives in `lib/firebaseConfig.js`.

## Deploy

`render.yaml` defines two free Render services (website and API). Follow
`docs/DEPLOY.md`. Settings are environment variables only; the names are in
`.env.example` (web) and `server/.env.example` (API). Never commit real values.
