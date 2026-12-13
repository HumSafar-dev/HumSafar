"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import SmallButton from "./ui/SmallButton";
import Notice from "./ui/Notice";

const REASONS = [
  ["harassment", "Harassment"],
  ["unsafe", "Unsafe behaviour"],
  ["no_show", "Didn't show up"],
  ["spam", "Spam"],
  ["fake_profile", "Fake profile"],
  ["other", "Something else"],
];

// Report or block one rider from inside a group.
export default function SafetyActions({ member, groupId, onBlocked }) {
  const [mode, setMode] = useState(null); // null | "report"
  const [reason, setReason] = useState("harassment");
  const [details, setDetails] = useState("");
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  async function report(e) {
    e.preventDefault();
    setError(null);
    try {
      await api("/safety/report", { method: "POST", body: { userId: member.userId, reason, details, groupId } });
      setMode(null);
      setMessage("Report sent. Thank you.");
    } catch (err) {
      setError(err.message);
    }
  }

  async function block() {
    if (!window.confirm(`Block ${member.name}? You won't be matched or chat with them again, and you'll leave any shared ride.`)) return;
    setError(null);
    try {
      await api("/safety/block", { method: "POST", body: { userId: member.userId } });
      onBlocked?.();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="mt-2.5">
      <div className="flex gap-4 font-mono text-[11px] uppercase">
        <button className="underline cursor-pointer" onClick={() => setMode(mode ? null : "report")}>
          report
        </button>
        <button className="underline cursor-pointer" onClick={block}>
          block
        </button>
      </div>
      {mode === "report" && (
        <form onSubmit={report} className="flex flex-col gap-2 mt-2.5 border-[3px] border-ink p-3 bg-paper">
          <select value={reason} onChange={(e) => setReason(e.target.value)} className="border-[3px] border-ink bg-yellow px-2 py-2 font-bold text-sm">
            {REASONS.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            maxLength={1000}
            placeholder="What happened? (optional)"
            className="border-[3px] border-ink px-2 py-2 font-bold text-sm min-h-[70px]"
          />
          <SmallButton type="submit" color="pink" className="self-start">
            Send report
          </SmallButton>
        </form>
      )}
      {message && <Notice kind="info">{message}</Notice>}
      <Notice>{error}</Notice>
    </div>
  );
}
