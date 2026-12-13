"use client";

import { useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { api } from "@/lib/api";
import { shrinkImage } from "@/lib/shrinkImage";
import Panel from "./ui/Panel";
import Chip from "./ui/Chip";
import SmallButton from "./ui/SmallButton";
import Notice from "./ui/Notice";

// Shows verification status and, if needed, lets the person upload an ID photo.
export default function VerificationPanel() {
  const { profile, refreshProfile } = useAuth();
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const status = profile.verificationStatus;

  async function upload(e) {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const image = await shrinkImage(file);
      await api("/verification/id-photo", { method: "POST", body: { image } });
      await refreshProfile();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel color={status === "verified" ? "yellow" : "paper"}>
      <div className="flex items-center gap-3 flex-wrap">
        <h2 className="font-accent text-xl uppercase">student verification</h2>
        <Chip color={status === "verified" ? "ink" : "paper"}>{status}</Chip>
      </div>

      {status === "verified" && <p className="font-bold mt-3">You&apos;re verified. Other riders see a verified badge next to your name.</p>}

      {status === "pending" && <p className="font-bold mt-3">Your ID photo is waiting for review. We&apos;ll let you know here once it&apos;s checked.</p>}

      {status === "unverified" && (
        <form onSubmit={upload} className="flex flex-col gap-3 mt-3">
          <p className="font-bold text-sm">
            Signing in with a college Google account (like name@college.edu.in) verifies you automatically. Otherwise, upload a
            photo of your student ID. Only an admin sees it, and it is deleted once checked.
          </p>
          <input
            type="file"
            accept="image/jpeg,image/png"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="font-mono text-xs"
          />
          <Notice>{error}</Notice>
          <SmallButton type="submit" color="pink" disabled={!file || busy} className="self-start">
            {busy ? "Uploading…" : "Upload ID photo"}
          </SmallButton>
        </form>
      )}
    </Panel>
  );
}
