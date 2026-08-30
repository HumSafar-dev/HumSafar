"use client";

import { useAuth } from "@/lib/AuthContext";
import BrutalButton from "./brutal/BrutalButton";

// Wraps content that requires a signed-in user (e.g. the request form).
// Shows a Google Sign-In prompt instead of children until auth resolves.
export default function SignInGate({ children }) {
  const { user, loading, error, signInWithGoogle, signOutUser } = useAuth();

  if (loading) {
    return (
      <p className="font-mono text-xs uppercase tracking-[0.08em] py-8 text-center">
        checking sign-in status…
      </p>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center gap-4 py-10 text-center">
        <p className="font-bold text-base">
          Sign in with Google to submit or view ride requests.
        </p>
        <BrutalButton onClick={signInWithGoogle} size="submit">
          Sign in with Google
        </BrutalButton>
        {error && (
          <p className="font-mono text-xs uppercase tracking-[0.05em] text-pink max-w-sm">
            {error} (expected until a real Firebase config is set in
            lib/firebaseConfig.js)
          </p>
        )}
      </div>
    );
  }

  return (
    <div>
      <div
        className="flex items-center justify-between gap-3 flex-wrap font-mono text-xs leading-[1.4] uppercase tracking-[0.06em]"
        style={{ paddingBottom: "14px", marginBottom: "18px", borderBottom: "4px solid #000000" }}
      >
        <span>signed in as {user.displayName || user.email}</span>
        <button onClick={signOutUser} className="underline cursor-pointer">
          sign out
        </button>
      </div>
      {children}
    </div>
  );
}
