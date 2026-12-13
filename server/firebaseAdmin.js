import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { readFileSync } from "fs";

// On your computer the key lives in server/firebase-service-account.json
// (never committed). On a host, paste the same JSON into the
// FIREBASE_SERVICE_ACCOUNT environment variable instead.
function loadServiceAccount() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    return JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
  }
  return JSON.parse(readFileSync(new URL("./firebase-service-account.json", import.meta.url)));
}

if (getApps().length === 0) {
  initializeApp({ credential: cert(loadServiceAccount()) });
}

export const adminAuth = getAuth();
