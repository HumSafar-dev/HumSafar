import { auth } from "./firebase";

export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export async function getToken() {
  return auth.currentUser ? auth.currentUser.getIdToken() : null;
}

// Calls the HumSafar API with the signed-in user's Firebase ID token.
// Throws an Error (with .status) when the server answers with an error.
export async function api(path, { method = "GET", body } = {}) {
  const token = await getToken();
  const res = await fetch(`${API_URL}/api${path}`, {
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
  const res = await fetch(`${API_URL}/api${path}`);
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return res.json();
}

// For endpoints that return a file (e.g. an ID photo) rather than JSON.
export async function apiBlob(path) {
  const token = await getToken();
  const res = await fetch(`${API_URL}/api${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return res.blob();
}
