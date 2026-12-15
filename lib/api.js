import { auth } from "./firebase";
import { createSlowWatch } from "./slowWatch";

// Set at build time. On your computer it falls back to the local API; on a host
// it must be set (see docs/DEPLOY.md), otherwise requests fail with a clear message.
const isDev = process.env.NODE_ENV !== "production";
const trim = (url) => (url || "").replace(/\/+$/, "");
export const API_URL = trim(process.env.NEXT_PUBLIC_API_URL) || (isDev ? "http://localhost:4000" : "");
// The chat server. Same as the API unless NEXT_PUBLIC_SOCKET_URL says otherwise.
export const SOCKET_URL = trim(process.env.NEXT_PUBLIC_SOCKET_URL) || API_URL;

// Tells the page when the server is slow to answer (a sleeping free host), see components/ColdStartNotice.js.
const slowWatch = createSlowWatch({
  onChange: (slow) => typeof window !== "undefined" && window.dispatchEvent(new CustomEvent("api-slow", { detail: slow })),
});
const request = (url, options) => slowWatch.watch(fetch(url, options));

function endpoint(path) {
  if (!API_URL) throw new Error("NEXT_PUBLIC_API_URL is not set for this build");
  return `${API_URL}/api${path}`;
}

export async function getToken() {
  return auth.currentUser ? auth.currentUser.getIdToken() : null;
}

// Calls the HumSafar API with the signed-in user's Firebase ID token.
// Throws an Error (with .status) when the server answers with an error.
export async function api(path, { method = "GET", body } = {}) {
  const token = await getToken();
  const res = await request(endpoint(path), {
    method,
    headers: {
      ...(body !== undefined && { "Content-Type": "application/json" }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

// Same, for public endpoints (no sign-in needed).
export async function apiPublic(path) {
  const res = await request(endpoint(path));
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return res.json();
}

// For endpoints that return a file (e.g. an ID photo) rather than JSON.
export async function apiBlob(path) {
  const token = await getToken();
  const res = await request(endpoint(path), { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return res.blob();
}
