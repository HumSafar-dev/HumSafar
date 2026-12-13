"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import Panel from "./ui/Panel";
import SmallButton from "./ui/SmallButton";
import Notice from "./ui/Notice";
import Chip from "./ui/Chip";

// Settle-up after (or during) a confirmed ride.
// Riders pay the driver their share (UPI link), then the driver confirms.
export default function SettlePanel({ group, onChange }) {
  const { settle, fare } = group;
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  if (!settle || !fare || fare.total === 0) return null;

  async function post(path, body) {
    setBusy(true);
    setError(null);
    try {
      await api(`/groups/${group.id}/${path}`, { method: "POST", body });
      onChange();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const riders = group.members.filter((m) => !m.isMe && m.role === "joining");

  return (
    <Panel>
      <h2 className="font-accent text-xl uppercase">settle up</h2>

      {!settle.iAmDriver && (
        <div className="mt-3 flex flex-col gap-3">
          <p className="font-bold">
            Pay <span className="font-accent text-xl">₹{settle.amount}</span> to {settle.driverName}.
          </p>
          {settle.link ? (
            <>
              <a
                href={settle.link}
                className="bg-yellow border-[3px] border-ink font-accent uppercase px-4 py-2 text-sm w-fit"
                style={{ boxShadow: "4px 4px 0 #000000" }}
              >
                Pay with UPI
              </a>
              <p className="font-mono text-[11px] uppercase">or send to {settle.upiId}. opens your UPI app on a phone.</p>
            </>
          ) : (
            <p className="font-mono text-[11px] uppercase">{settle.driverName} hasn&apos;t added a UPI ID. Ask in the chat how to pay.</p>
          )}
          {settle.myPayment === "unpaid" ? (
            <SmallButton color="pink" disabled={busy} onClick={() => post("pay")} className="w-fit">
              I&apos;ve paid
            </SmallButton>
          ) : (
            <Chip color={settle.myPayment === "confirmed" ? "yellow" : "paper"}>
              {settle.myPayment === "confirmed" ? "payment confirmed" : "waiting for the driver to confirm"}
            </Chip>
          )}
        </div>
      )}

      {settle.iAmDriver && (
        <ul className="mt-3 flex flex-col gap-3">
          {riders.map((m) => (
            <li key={m.userId} className="flex flex-wrap items-center justify-between gap-2 border-[3px] border-ink p-3">
              <span className="font-bold">
                {m.name} owes ₹{settle.amount}
              </span>
              {m.payment === "confirmed" ? (
                <Chip color="yellow">received</Chip>
              ) : (
                <SmallButton color={m.payment === "marked" ? "pink" : "paper"} disabled={busy} onClick={() => post("confirm-payment", { userId: m.userId })}>
                  {m.payment === "marked" ? "They paid: confirm" : "Mark received"}
                </SmallButton>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-2">
        <Notice>{error}</Notice>
      </div>
    </Panel>
  );
}
