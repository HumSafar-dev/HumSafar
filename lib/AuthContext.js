"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { auth, googleProvider } from "./firebase";
import { api } from "./api";

const AuthContext = createContext(null);

// Holds the Firebase user and the HumSafar profile (from our own API).
// profile === null while loading or when the person hasn't set one up yet:
// check `profileLoading` to tell the two apart.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [error, setError] = useState(null);

  const refreshProfile = useCallback(async () => {
    setProfileLoading(true);
    try {
      setProfile(await api("/users/me"));
    } catch (err) {
      setProfile(null);
      if (err.status !== 404) setError(err.message);
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    return onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setLoading(false);
      if (firebaseUser) refreshProfile();
      else setProfile(null);
    });
  }, [refreshProfile]);

  async function signInWithGoogle() {
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setError(err.message || "Sign-in failed.");
    }
  }

  async function saveProfile(fields) {
    // POST creates the profile on first save and updates it afterwards.
    setProfile(await api("/users/me", { method: "POST", body: fields }));
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        profile,
        profileLoading,
        error,
        signInWithGoogle,
        signOutUser: () => signOut(auth),
        saveProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
