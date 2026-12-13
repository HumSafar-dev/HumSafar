"use client";

import { useAuth } from "@/lib/AuthContext";
import BrutalButton from "./brutal/BrutalButton";
import ProfileForm from "./ProfileForm";
import Notice from "./ui/Notice";

// Wraps content that needs a signed-in user with a profile.
// Shows Google sign-in, then profile setup, then the children.
export default function SignInGate({ children, bare = false }) {
  const { user, loading, profile, profileLoading, error, signInWithGoogle, signOutUser } = useAuth();

  if (loading || (user && profileLoading && !profile)) {
    return <p className="font-mono text-xs uppercase tracking-[0.08em] py-8 text-center">checking sign-in status…</p>;
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center gap-4 py-10 text-center">
        <p className="font-bold text-base">Sign in with Google to find a ride.</p>
        <BrutalButton onClick={signInWithGoogle} size="submit">
          Sign in with Google
        </BrutalButton>
        <Notice>{error}</Notice>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex flex-col gap-4 py-4">
        <p className="font-bold text-base">One quick thing: set up your profile.</p>
        <ProfileForm submitLabel="Save and continue" />
        <button onClick={signOutUser} className="underline cursor-pointer font-mono text-xs uppercase self-start">
          sign out
        </button>
      </div>
    );
  }

  return (
    <div>
      {!bare && (
        <div
          className="flex items-center justify-between gap-3 flex-wrap font-mono text-xs leading-[1.4] uppercase tracking-[0.06em]"
          style={{ paddingBottom: "14px", marginBottom: "18px", borderBottom: "4px solid #000000" }}
        >
          <span>
            signed in as {profile.name}
            {profile.verificationStatus === "verified" ? " · verified" : ""}
          </span>
          <button onClick={signOutUser} className="underline cursor-pointer">
            sign out
          </button>
        </div>
      )}
      {children}
    </div>
  );
}
