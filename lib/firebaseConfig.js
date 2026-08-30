// HumSafar — Firebase configuration
//
// PLACEHOLDER FILE. Sign-in and Firestore reads/writes will NOT work until
// you replace the values below with a real Firebase project config
// (Firebase Console -> Project Settings -> General -> Your apps -> SDK
// setup and configuration), and enable Google as a Sign-In provider under
// Authentication -> Sign-in method.
//
// Until then: lib/firebase.js still calls initializeApp() with these fake
// values (that succeeds locally — Firebase doesn't validate credentials
// until a real network call is made), but any actual sign-in attempt or
// Firestore read/write will fail. See the TODO stubs in
// lib/firestoreRequests.js for where real persistence gets wired in.

export const firebaseConfig = {
  apiKey: "REPLACE_WITH_REAL_CONFIG",
  authDomain: "REPLACE_WITH_REAL_CONFIG",
  projectId: "REPLACE_WITH_REAL_CONFIG",
  storageBucket: "REPLACE_WITH_REAL_CONFIG",
  messagingSenderId: "REPLACE_WITH_REAL_CONFIG",
  appId: "REPLACE_WITH_REAL_CONFIG",
};
