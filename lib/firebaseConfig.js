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

// Import the functions you need from the SDKs you need
// import { initializeApp } from "firebase/app";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Initialize Firebase
// const app = initializeApp(firebaseConfig);
export const firebaseConfig = {
  apiKey: "AIzaSyDDIuMndAZsfXMs61CueRGLiSkO4CuPe5o",
  authDomain: "humsafar-41426.firebaseapp.com",
  projectId: "humsafar-41426",
  storageBucket: "humsafar-41426.firebasestorage.app",
  messagingSenderId: "525127116507",
  appId: "1:525127116507:web:04b70e7947631f99598efe",
};

