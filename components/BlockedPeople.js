"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { useApiData } from "@/lib/useApiData";
import Panel from "./ui/Panel";
import SmallButton from "./ui/SmallButton";
import Notice from "./ui/Notice";

// The people you blocked, with a way to undo it. Blocking happens from a ride group.
export default function BlockedPeople() {
  const { data, error, reload } = useApiData("/safety/blocked");
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState(null);

  async function unblock(person) {
    if (!window.confirm(`Unblock ${person.name}? You could be matched or chat with them again.`)) return;
    setBusyId(person.userId);
    setActionError(null);
    try {
      await api(`/safety/block/${person.userId}`, { method: "DELETE" });
      reload();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Panel>
      <h2 className="font-accent text-xl uppercase">people you blocked</h2>
      {!data ? (
        <p className="font-mono text-xs uppercase mt-3">{error || "loading…"}</p>
      ) : data.length === 0 ? (
        <p className="font-mono text-xs uppercase mt-3">nobody. you can block someone from a ride group.</p>
      ) : (
        <ul className="flex flex-col gap-3 mt-3">
          {data.map((p) => (
            <li key={p.userId} className="flex items-center justify-between gap-3 flex-wrap border-[3px] border-ink p-3">
              <span className="font-bold">{p.name}</span>
              <SmallButton color="paper" onClick={() => unblock(p)} disabled={busyId === p.userId}>
                Unblock
              </SmallButton>
            </li>
          ))}
        </ul>
      )}
      <Notice>{actionError}</Notice>
    </Panel>
  );
}
