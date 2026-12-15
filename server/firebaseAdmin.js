import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { existsSync, readFileSync } from "fs";

// On your computer the key lives in server/firebase-service-account.json
// (never committed). On a host where that file isn't present, paste the same
// JSON into the FIREBASE_SERVICE_ACCOUNT_JSON environment variable instead.
// (FIREBASE_SERVICE_ACCOUNT is the older name and still works.)
function loadServiceAccount() {
  const file = new URL("./firebase-service-account.json", import.meta.url);
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  const json = process.env.FIREBASE_SERVICE_ACCOUNT_JSON || process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!json) {
    throw new Error("Firebase key missing: add server/firebase-service-account.json or set FIREBASE_SERVICE_ACCOUNT_JSON");
  }
  try {
    return JSON.parse(json);
  } catch {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON. Paste the whole key file, unchanged.");
  }
}

if (getApps().length === 0) {
  initializeApp({ credential: cert(loadServiceAccount()) });
}

export const adminAuth = getAuth();
