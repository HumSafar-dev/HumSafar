"use client";

import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { api } from "@/lib/api";
import SmallButton from "./ui/SmallButton";
import Notice from "./ui/Notice";

// For people who signed up before the privacy policy and terms existed (or after they changed).
// New accounts agree on the sign-up form, so this stays hidden for them.
export default function ConsentNotice() {
  const { profile, refreshProfile } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  if (!profile || profile.consentAccepted) return null;

  async function agree() {
    setBusy(true);
    setError(null);
    try {
      await api("/users/me/consent", { method: "POST" });
      await refreshProfile();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="bg-blue text-paper border-[3px] border-ink p-3 mb-5 flex flex-wrap items-center gap-x-4 gap-y-2" role="status">
      <p className="font-bold text-sm flex-1 min-w-[220px]">
        We now have a <Link href="/privacy" className="underline">privacy policy</Link> and{" "}
        <Link href="/terms" className="underline">terms</Link>. Please read them and agree to keep using HumSafar.
      </p>
      <SmallButton color="yellow" onClick={agree} disabled={busy}>
        I agree
      </SmallButton>
      <Notice>{error}</Notice>
    </div>
  );
}
