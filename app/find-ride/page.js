"use client";

import { VERIFY_LINK } from "@/lib/verification";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import RequestForm from "@/components/RequestForm";
import SignInGate from "@/components/SignInGate";
import PageShell, { PageTitle } from "@/components/PageShell";
import MarqueeStrip from "@/components/brutal/MarqueeStrip";
import StickerTag from "@/components/brutal/StickerTag";
import MapFrame from "@/components/brutal/MapFrame";
import MemberRow from "@/components/MemberRow";
import FareBox from "@/components/FareBox";
import Panel from "@/components/ui/Panel";
import SmallButton from "@/components/ui/SmallButton";
import Notice from "@/components/ui/Notice";
import { useAuth } from "@/lib/AuthContext";
import { api } from "@/lib/api";
import { useApiData } from "@/lib/useApiData";
import { getRoadDistanceKm } from "@/lib/geo";
import { MODE_LABELS, formatDate } from "@/lib/constants";
import { suspendedUntilOf } from "@/lib/suspension";
import { formatIST } from "@/lib/dates";

// Leaflet touches `window` on import, so it can only run client-side.
const MapView = dynamic(() => import("@/components/MapView"), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full flex items-center justify-center font-mono text-xs uppercase tracking-[0.08em]">
      loading map…
    </div>
  ),
});

export default function FindRidePage() {
  return (
    <PageShell center="find a ride">
      <PageTitle title="find a ride">
        post a request. we match you with people nearby, headed the same way.
      </PageTitle>
      <SignInGate>
        <FindRide />
      </SignInGate>
    </PageShell>
  );
}

function FindRide() {
  const { profile } = useAuth();
  const { data, error: loadError, loading, reload } = useApiData("/matches", { refreshMs: 30000 });
  const matches = useMemo(() => data || [], [data]);
  const [liveFields, setLiveFields] = useState({ mode: "cab", sameGenderOnly: false, detourOk: false });
  const loaded = !loading;
  const formError = loadError;

  async function handleSubmit(data) {
    const distanceKm = await getRoadDistanceKm(data.src, data.dst);
    if (distanceKm == null) {
      throw new Error("Couldn't reach the route-distance service (OSRM). Try again in a moment.");
    }
    await api("/rides", { method: "POST", body: { ...data, distanceKm } });
    reload();
  }

  // Map pins: my own requests (exact) and the people I could ride with (approximate).
  const pins = useMemo(() => {
    const seen = new Map();
    for (const m of matches) {
      for (const p of m.group?.members || []) {
        seen.set(p.requestId, {
          id: p.requestId,
          lat: p.src.lat,
          lng: p.src.lng,
          role: p.role,
          title: p.isMe ? "You" : p.name,
          subtitle: p.isMe ? "your pickup" : "approximate pickup",
        });
      }
      if (!m.group) {
        const r = m.request;
        seen.set(r._id, {
          id: r._id,
          lat: r.src.location.coordinates[1],
          lng: r.src.location.coordinates[0],
          role: r.role,
          title: "You",
          subtitle: "your pickup",
        });
      }
    }
    return [...seen.values()];
  }, [matches]);

  return (
    <div
      className="grid items-start gap-7"
      style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 430px), 1fr))" }}
    >
      <section className="flex flex-col gap-[22px]" style={{ minWidth: 0 }}>
        <div className="flex flex-wrap gap-3.5">
          <StickerTag color="yellow" rotate={-7} variant="accent">
            {MODE_LABELS[liveFields.mode]}
          </StickerTag>
          {liveFields.sameGenderOnly && (
            <StickerTag color="pink" rotate={5} variant="accent">
              same gender only
            </StickerTag>
          )}
          {liveFields.detourOk && (
            <StickerTag color="blue" rotate={-4} variant="accent">
              flexible pickup
            </StickerTag>
          )}
        </div>

        <Panel style={{ boxShadow: "10px 10px 0 #000000" }}>
          <RequestForm
            onSubmit={handleSubmit}
            onFieldsChange={setLiveFields}
            blockedReason={
              suspendedUntilOf(profile)
                ? `you're suspended until ${formatIST(suspendedUntilOf(profile))}`
                : profile.verificationStatus !== "verified"
                  ? "verify your ID to post a request"
                  : null
            }
          />
        </Panel>

        <MarqueeStrip text="matches • matches • matches • matches • matches" size={15} tracking="0.14em" />

        <Notice>{formError}</Notice>
        {!loaded && <p className="font-mono text-xs uppercase">loading your matches…</p>}
        {loaded && matches.length === 0 && (
          <p className="font-mono text-xs uppercase tracking-[0.06em] text-center border-[3px] border-dashed border-ink py-8">
            no open requests yet. post one above.
          </p>
        )}
        <div className="flex flex-col gap-6">
          {matches.map((m) => (
            <MatchCard key={m.request._id} match={m} verified={profile.verificationStatus === "verified"} suspended={!!suspendedUntilOf(profile)} onChanged={reload} />
          ))}
        </div>
      </section>

      <section className="sticky" style={{ top: "20px", minWidth: 0 }}>
        <MapFrame>
          <MapView pins={pins} />
        </MapFrame>
        <p className="font-mono text-[11px] tracking-[0.06em] uppercase" style={{ margin: "14px 2px 0" }}>
          other riders show about 500 m off until you both accept
        </p>
      </section>
    </div>
  );
}

const STATE_TEXT = {
  group: "possible group found",
  waiting: "waiting for riders",
  unmatched: "no match yet",
  unavailable: "not matchable",
};

function MatchCard({ match, verified, suspended, onChanged }) {
  const router = useRouter();
  const { request, state, group } = match;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function run(fn) {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const propose = () =>
    run(async () => {
      const g = await api("/groups/propose", { method: "POST", body: { requestId: request._id } });
      router.push(`/groups/${g.id}`);
    });

  const cancel = () =>
    run(async () => {
      await api(`/rides/${request._id}/cancel`, { method: "PATCH" });
      onChanged();
    });

  return (
    <Panel color={state === "group" ? "yellow" : "paper"}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-accent text-lg uppercase tracking-[0.02em]">
          {request.role === "offering" ? "offering" : "joining"} · {formatDate(request.date)} · {request.earliest}–{request.latest}
        </span>
        <span className="font-mono text-[11px] uppercase font-bold">{STATE_TEXT[state]}</span>
      </div>
      <p className="font-mono text-[11px] uppercase tracking-[0.04em] mt-1.5">
        {MODE_LABELS[request.mode]} · {request.src.label.split(",")[0]} → {request.dst.label.split(",")[0]}
      </p>

      {group && (
        <ul className="flex flex-col gap-2.5 mt-4">
          {group.members.map((p) => (
            <MemberRow key={p.requestId} member={p} />
          ))}
        </ul>
      )}
      {group && <FareBox fare={group.fare} />}
      {state === "waiting" && (
        <p className="font-bold text-sm mt-3">You&apos;re offering a ride. We&apos;ll show riders here as soon as someone matches.</p>
      )}

      <div className="flex flex-wrap items-center gap-3 mt-4">
        {group && (
          <SmallButton color="pink" onClick={propose} disabled={busy || !verified || suspended}>
            Propose this group
          </SmallButton>
        )}
        <SmallButton color="paper" onClick={cancel} disabled={busy}>
          Cancel request
        </SmallButton>
        {group && suspended && <span className="font-mono text-[11px] uppercase">you&apos;re suspended, so you can&apos;t propose right now</span>}
        {group && !suspended && !verified && (
          <span className="font-mono text-[11px] uppercase">
            verify your ID on the <Link href={VERIFY_LINK} className="underline">profile page</Link> to propose
          </span>
        )}
      </div>
      <div className="mt-2">
        <Notice>{error}</Notice>
      </div>
    </Panel>
  );
}
