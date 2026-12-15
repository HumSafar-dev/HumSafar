"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import { api } from "@/lib/api";
import Panel from "./ui/Panel";
import SmallButton from "./ui/SmallButton";
import Notice from "./ui/Notice";

// Removes the person's account and data (see docs/ARCHITECTURE.md, "Deleting an account").
export default function DeleteAccount() {
  const router = useRouter();
  const { signOutUser } = useAuth();
  const [open, setOpen] = useState(false);
  const [word, setWord] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      await api("/users/me", { method: "DELETE", body: { confirm: "DELETE" } });
      await signOutUser();
      router.push("/");
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Panel>
      <h2 className="font-accent text-xl uppercase">delete my account</h2>
      <p className="font-bold text-sm mt-2">
        This removes your profile, ID photo, notifications, usual rides, chat messages and requests, and takes you out of any ride
        that hasn&apos;t happened yet. It can&apos;t be undone.
      </p>
      {!open ? (
        <div className="mt-4">
          <SmallButton color="paper" onClick={() => setOpen(true)}>
            Delete my account…
          </SmallButton>
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-3">
          <label htmlFor="delete-word" className="font-accent text-sm uppercase tracking-[0.06em]">
            Type DELETE to confirm
          </label>
          <input
            id="delete-word"
            value={word}
            onChange={(e) => setWord(e.target.value)}
            autoComplete="off"
            className="border-[3px] border-ink bg-paper px-[13px] py-3 font-bold text-base max-w-[260px]"
          />
          <div className="flex gap-3 flex-wrap">
            <SmallButton color="pink" onClick={remove} disabled={busy || word !== "DELETE"}>
              {busy ? "Deleting…" : "Delete everything"}
            </SmallButton>
            <SmallButton color="paper" onClick={() => { setOpen(false); setWord(""); }} disabled={busy}>
              Keep my account
            </SmallButton>
          </div>
          <Notice>{error}</Notice>
        </div>
      )}
    </Panel>
  );
}
