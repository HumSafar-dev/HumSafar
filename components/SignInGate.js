"use client";

import { useAuth } from "@/lib/AuthContext";

// Wraps content that requires a signed-in user (e.g. the request form).
// Shows a Google Sign-In prompt instead of children until auth resolves.
export default function SignInGate({ children }) {
  const { user, loading, error, signInWithGoogle, signOutUser } = useAuth();

  if (loading) {
    return (
      <p className="text-sm text-[var(--foreground)]/60 py-8 text-center">
        Checking sign-in status…
      </p>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center gap-4 py-12 text-center">
        <p className="text-[var(--foreground)]/80">
          Sign in with Google to submit or view ride requests.
        </p>
        <button
          onClick={signInWithGoogle}
          className="inline-flex items-center gap-2 rounded-full border border-black/10 dark:border-white/20 px-6 py-2.5 font-medium hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
        >
          Sign in with Google
        </button>
        {error && (
          <p className="text-sm text-red-600 max-w-sm">
            {error} (expected until a real Firebase config is set in
            lib/firebaseConfig.js)
          </p>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-end gap-3 mb-4 text-sm">
        <span className="text-[var(--foreground)]/70">
          Signed in as {user.displayName || user.email}
        </span>
        <button
          onClick={signOutUser}
          className="underline text-[var(--foreground)]/60 hover:text-[var(--foreground)]"
        >
          Sign out
        </button>
      </div>
      {children}
    </div>
  );
}
