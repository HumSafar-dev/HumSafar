// HumSafar — Firestore persistence layer for ride requests.
//
// TODO: NOT YET WIRED IN. These are stubs, kept in their own file so they
// don't block the rest of the app. The /find-ride page currently manages
// requests in local React state (an in-memory array) instead of calling
// these. Once lib/firebaseConfig.js holds a real Firebase project config:
//
//   1. Implement each function below using the Firestore v9 modular SDK
//      (import { collection, addDoc, deleteDoc, doc, onSnapshot, query }
//      from "firebase/firestore"; db is already exported from ./firebase).
//   2. Swap the local-state calls in app/find-ride/page.js for these.
//
// Suggested collection: "requests", one document per ride request, shape
// matching the request objects matching.js already expects (see
// PLANNING.md / lib/matching.js).

/**
 * TODO: Subscribe to all active requests in real time.
 * Should call onSnapshot(collection(db, "requests"), ...) and invoke
 * `callback` with the latest array of request docs (including doc.id)
 * on every change. Must return the unsubscribe function.
 */
export function subscribeToRequests(callback) {
  console.warn(
    "subscribeToRequests() is a TODO stub — Firestore is not configured yet."
  );
  return () => {};
}

/**
 * TODO: Persist a new ride request.
 * Should call addDoc(collection(db, "requests"), requestData) and return
 * the new document's id (this becomes the "my request id" stored in
 * localStorage for the cancel-my-request feature).
 */
export async function createRequest(requestData) {
  throw new Error(
    "createRequest() is a TODO stub — Firestore is not configured yet."
  );
}

/**
 * TODO: Remove a request the current user owns.
 * Should call deleteDoc(doc(db, "requests", requestId)).
 */
export async function deleteRequest(requestId) {
  throw new Error(
    "deleteRequest() is a TODO stub — Firestore is not configured yet."
  );
}

/**
 * TODO: Aggregate stats for the landing page's impact section
 * (total active requests, total matched groups, total estimated ₹ saved).
 * Firestore's getCountFromServer() can cover the first cheaply; matched
 * groups / ₹ saved likely need either a maintained aggregate doc (cheapest)
 * or a client-side reduce over subscribeToRequests() + matching.js.
 */
export async function getImpactStats() {
  throw new Error(
    "getImpactStats() is a TODO stub — Firestore is not configured yet."
  );
}
