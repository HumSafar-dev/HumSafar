"use client";

import Link from "next/link";
import { VERIFY_LINK } from "@/lib/verification";
import { suspendedUntilOf } from "@/lib/suspension";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import PageShell, { PageTitle } from "@/components/PageShell";
import SignInGate from "@/components/SignInGate";
import MemberRow from "@/components/MemberRow";
import Chat from "@/components/Chat";
import SafetyActions from "@/components/SafetyActions";
import RatingBox from "@/components/RatingBox";
import SosButton from "@/components/SosButton";
import FareBox from "@/components/FareBox";
import SettlePanel from "@/components/SettlePanel";
import Panel from "@/components/ui/Panel";
import SmallButton from "@/components/ui/SmallButton";
import Notice from "@/components/ui/Notice";
import Chip from "@/components/ui/Chip";
import { useAuth } from "@/lib/AuthContext";
import { api } from "@/lib/api";
import { useApiData } from "@/lib/useApiData";

export default function GroupPage() {
  return (
    <PageShell center="your ride group">
      <SignInGate>
        <Group />
      </SignInGate>
    </PageShell>
  );
}

const STATUS_TEXT = {
  proposed: "waiting for everyone to accept",
  confirmed: "confirmed",
  completed: "ride done",
  cancelled: "cancelled",
};

function Group() {
  const { id } = useParams();
  const router = useRouter();
  const { profile } = useAuth();
  // Proposals change when other people answer, so keep checking.
  const { data: group, error: loadError, setData: setGroup, reload } = useApiData(`/groups/${id}`, { refreshMs: 10000 });
  const [actionError, setError] = useState(null);
  const error = actionError || loadError;
  const [busy, setBusy] = useState(false);
  const load = reload;

  async function act(path, then) {
    setBusy(true);
    setError(null);
    try {
      const res = await api(`/groups/${id}/${path}`, { method: "POST" });
      if (then) then(res);
      else setGroup(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (error && !group) return <Notice>{error}</Notice>;
  if (!group) return <p className="font-mono text-xs uppercase">loading group…</p>;

  const mine = group.members.find((m) => m.isMe);

  return (
    <>
      <PageTitle title="your ride group">
        {group.exact
          ? "exact pickup points are now shared with the group."
          : "other riders' pickup points stay approximate until everyone accepts."}
      </PageTitle>

      <div
        className="grid items-start gap-7"
        style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 430px), 1fr))" }}
      >
        <section className="flex flex-col gap-6" style={{ minWidth: 0 }}>
          <Panel color={group.status === "confirmed" ? "yellow" : "paper"}>
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <span className="font-accent text-xl uppercase">{STATUS_TEXT[group.status]}</span>
              <Chip color="ink">{group.members.length} riders</Chip>
            </div>

            <ul className="flex flex-col gap-2.5 mt-4">
              {group.members.map((m) => (
                <MemberRow key={m.requestId} member={m}>
                  {!m.isMe && group.status === "completed" && (
                    <RatingBox
                      member={m}
                      groupId={group.id}
                      alreadyRated={group.ratedByMe?.includes(m.userId)}
                      onRated={reload}
                    />
                  )}
                  {!m.isMe && <SafetyActions member={m} groupId={group.id} onBlocked={() => router.push("/my-rides")} />}
                </MemberRow>
              ))}
            </ul>

            <FareBox fare={group.fare} />

            <div className="flex flex-wrap gap-3 mt-5">
              {group.status === "proposed" && mine.status === "pending" && (
                <SmallButton color="pink" disabled={busy || profile.verificationStatus !== "verified" || !!suspendedUntilOf(profile)} onClick={() => act("accept")}>
                  Accept
                </SmallButton>
              )}
              {group.status === "proposed" && mine.status === "accepted" && (
                <span className="font-mono text-xs uppercase self-center">you accepted. waiting for the others.</span>
              )}
              {["proposed", "confirmed"].includes(group.status) && (
                <SmallButton
                  color="paper"
                  disabled={busy}
                  onClick={() => act("decline", () => router.push("/my-rides"))}
                >
                  {group.status === "proposed" ? "Decline" : "Leave this ride"}
                </SmallButton>
              )}
              {group.status === "confirmed" && (
                <SmallButton color="blue" disabled={busy} onClick={() => act("complete")}>
                  Ride done
                </SmallButton>
              )}
            </div>
            {suspendedUntilOf(profile) && group.status === "proposed" && (
              <p className="font-mono text-[11px] uppercase mt-3">you&apos;re suspended, so you can&apos;t accept right now.</p>
            )}
            {!suspendedUntilOf(profile) && profile.verificationStatus !== "verified" && group.status === "proposed" && (
              <p className="font-mono text-[11px] uppercase mt-3">
                verify your ID on the <Link href={VERIFY_LINK} className="underline">profile page</Link> to accept.
              </p>
            )}
            <div className="mt-2">
              <Notice>{error}</Notice>
            </div>
          </Panel>
        </section>

        <section className="flex flex-col gap-6" style={{ minWidth: 0 }}>
          {["confirmed", "completed"].includes(group.status) && <SettlePanel group={group} onChange={reload} />}
          {["confirmed", "completed"].includes(group.status) ? (
            <>
              {group.status === "confirmed" && <SosButton groupId={group.id} />}
              <Chat groupId={group.id} open={group.chatOpen} myUserId={profile.id} onClosed={load} />
            </>
          ) : (
            <Panel>
              <p className="font-bold">The group chat opens as soon as everyone has accepted.</p>
            </Panel>
          )}
        </section>
      </div>
    </>
  );
}
