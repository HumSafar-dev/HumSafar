"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { api, apiBlob } from "@/lib/api";
import { shrinkImage } from "@/lib/shrinkImage";
import { STATUS_LABEL } from "@/lib/verification";
import Panel from "./ui/Panel";
import Chip from "./ui/Chip";
import SmallButton from "./ui/SmallButton";
import Notice from "./ui/Notice";

const CHIP_COLOR = { verified: "yellow", pending: "blue", rejected: "pink", unverified: "paper" };

// Verification status, and the upload step for people who aren't verified.
export default function VerificationPanel({ onDone }) {
  const { profile } = useAuth();
  const status = profile.verificationStatus;
  const [replacing, setReplacing] = useState(false); // choosing a different photo while one is pending

  return (
    <Panel color={status === "verified" ? "yellow" : "paper"} id="verify">
      <div className="flex items-center gap-3 flex-wrap">
        <h2 className="font-accent text-xl uppercase">student verification</h2>
        <Chip color={CHIP_COLOR[status] || "paper"}>{STATUS_LABEL[status] || status}</Chip>
      </div>

      {status === "verified" && (
        <p className="font-bold mt-3">You&apos;re verified. You can post and join rides, and other riders see a verified badge by your name.</p>
      )}

      {status === "pending" && (
        <div className="mt-3 flex flex-col gap-3">
          <p className="font-bold">Your ID photo is waiting for review. We&apos;ll tell you here once it&apos;s checked. Until then you can browse, but not post or join rides.</p>
          <MyPhoto />
          {replacing ? (
            <Uploader label="Choose a different photo" onUploaded={() => { setReplacing(false); onDone?.(); }} />
          ) : (
            <button type="button" className="underline font-mono text-xs uppercase self-start cursor-pointer" onClick={() => setReplacing(true)}>
              wrong photo? choose another
            </button>
          )}
        </div>
      )}

      {(status === "unverified" || status === "rejected") && (
        <div className="mt-3 flex flex-col gap-3">
          {status === "rejected" && (
            <div className="border-[3px] border-ink bg-pink p-3">
              <p className="font-mono text-[11px] uppercase">your photo wasn&apos;t accepted</p>
              <p className="font-bold mt-1">{profile.verificationNote || "Please upload a clearer photo of your college ID."}</p>
            </div>
          )}
          <p className="font-bold text-sm">
            Signing in with a college Google account (like name@college.edu.in) verifies you automatically. Otherwise, upload a photo of
            your college ID. Until you&apos;re verified you can browse, but not post or join rides. Only you and an admin can see the
            photo, and it is deleted once it&apos;s checked.
          </p>
          <Uploader label={status === "rejected" ? "Upload a new photo" : undefined} onUploaded={onDone} />
        </div>
      )}
    </Panel>
  );
}

// The big "tap to choose" box, a preview of the choice, and the upload button.
function Uploader({ label = "Tap to choose your college ID photo", onUploaded }) {
  const { refreshProfile } = useAuth();
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => previewUrl && URL.revokeObjectURL(previewUrl), [previewUrl]);

  function choose(e) {
    const picked = e.target.files?.[0] || null;
    setError(null);
    if (picked && !/^image\/(jpeg|png)$/.test(picked.type)) {
      setFile(null);
      setError("Please choose a JPG or PNG photo.");
      return;
    }
    setFile(picked);
  }

  async function upload(e) {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const image = await shrinkImage(file);
      await api("/verification/id-photo", { method: "POST", body: { image } });
      await refreshProfile();
      onUploaded?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={upload} className="flex flex-col gap-3">
      <label
        className="block border-4 border-dashed border-ink bg-yellow p-5 text-center cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-4 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-blue"
        style={{ boxShadow: "6px 6px 0 #000000" }}
      >
        {/* No `capture` attribute, so phones offer both the camera and the gallery. */}
        <input type="file" accept="image/jpeg,image/png" onChange={choose} className="sr-only" aria-label="Choose your college ID photo" />
        {file ? (
          <span className="flex items-center gap-4 text-left">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={previewUrl} alt="Preview of the chosen photo" className="w-24 h-24 object-cover border-[3px] border-ink bg-paper shrink-0" />
            <span className="min-w-0">
              <span className="block font-bold text-base break-all">{file.name}</span>
              <span className="block font-mono text-[11px] uppercase mt-1">{Math.max(1, Math.round(file.size / 1024))} KB · tap to change</span>
            </span>
          </span>
        ) : (
          <span>
            <span className="block font-accent text-2xl uppercase leading-tight">{label}</span>
            <span className="block font-mono text-[11px] uppercase mt-2">camera or gallery · JPG or PNG</span>
          </span>
        )}
      </label>
      <Notice>{error}</Notice>
      {file ? (
        <SmallButton type="submit" color="pink" disabled={busy} className="self-start">
          {busy ? "Uploading…" : "Upload ID photo"}
        </SmallButton>
      ) : (
        <p className="font-mono text-xs uppercase tracking-[0.05em]">choose a photo first</p>
      )}
    </form>
  );
}

// My own photo while it waits. It needs my sign-in, so it is fetched as a blob.
function MyPhoto() {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    let made;
    let ignore = false;
    apiBlob("/verification/id-photo").then(
      (blob) => {
        made = URL.createObjectURL(blob);
        if (!ignore) setUrl(made);
      },
      () => {}
    );
    return () => {
      ignore = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, []);
  if (!url) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt="The ID photo you sent" className="border-[3px] border-ink max-h-[220px] self-start" />;
}
