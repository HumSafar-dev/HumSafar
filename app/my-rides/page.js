"use client";

import { useState } from "react";
import Link from "next/link";
import PageShell, { PageTitle } from "@/components/PageShell";
import SignInGate from "@/components/SignInGate";
import Panel from "@/components/ui/Panel";
import SmallButton from "@/components/ui/SmallButton";
import Chip from "@/components/ui/Chip";
import Notice from "@/components/ui/Notice";
import { api } from "@/lib/api";
import { useApiData } from "@/lib/useApiData";
import { MODE_LABELS, formatDate } from "@/lib/constants";

export default function MyRidesPage() {
  return (
    <PageShell center="my rides">
      <PageTitle title="my rides">your groups and your requests.</PageTitle>
      <SignInGate>
        <MyRides />
      </SignInGate>
    </PageShell>
  );
}

function MyRides() {
  const groupsData = useApiData("/groups");
  const requestsData = useApiData("/rides/mine");
  const groups = groupsData.data;
  const requests = requestsData.data;
  const [actionError, setError] = useState(null);
  const error = actionError || groupsData.error || requestsData.error;

  async function cancel(id) {
    try {
      await api(`/rides/${id}/cancel`, { method: "PATCH" });
      requestsData.reload();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!groups || !requests) return <Notice kind="info">{error || "loading…"}</Notice>;

  return (
    <div className="flex flex-col gap-10">
      <Notice>{error}</Notice>

      <section className="flex flex-col gap-4">
        <h2 className="font-accent text-2xl uppercase">groups</h2>
        {groups.length === 0 && <p className="font-mono text-xs uppercase">no groups yet. propose one from find a ride.</p>}
        {groups.map((g) => (
          <Panel key={g.id} color={g.status === "confirmed" ? "yellow" : "paper"}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <Chip color="ink">{g.status}</Chip>{" "}
                <span className="font-bold">{g.members.map((m) => (m.isMe ? "you" : m.name)).join(", ")}</span>
                <p className="font-mono text-[11px] uppercase mt-1.5">
                  {formatDate(g.members[0].date || "")} {g.members[0].earliest}–{g.members[0].latest} · {MODE_LABELS[g.members[0].mode]}
                </p>
              </div>
              <Link href={`/groups/${g.id}`}>
                <SmallButton color="pink">Open</SmallButton>
              </Link>
            </div>
          </Panel>
        ))}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="font-accent text-2xl uppercase">requests</h2>
        {requests.length === 0 && <p className="font-mono text-xs uppercase">nothing posted yet.</p>}
        {requests.map((r) => (
          <Panel key={r._id}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <Chip color={r.status === "open" ? "yellow" : "paper"}>{r.status}</Chip>{" "}
                <span className="font-bold">
                  {r.role} · {formatDate(r.date)} · {r.earliest}–{r.latest}
                </span>
                <p className="font-mono text-[11px] uppercase mt-1.5">
                  {MODE_LABELS[r.mode]} · {r.src.label.split(",")[0]} → {r.dst.label.split(",")[0]}
                </p>
              </div>
              {r.status === "open" && (
                <SmallButton color="paper" onClick={() => cancel(r._id)}>
                  Cancel
                </SmallButton>
              )}
            </div>
          </Panel>
        ))}
      </section>
    </div>
  );
}
