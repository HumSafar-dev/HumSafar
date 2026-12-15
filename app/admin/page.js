"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import PageShell, { PageTitle } from "@/components/PageShell";
import SignInGate from "@/components/SignInGate";
import FitHeading from "@/components/ui/FitHeading";
import Panel from "@/components/ui/Panel";
import SmallButton from "@/components/ui/SmallButton";
import Notice from "@/components/ui/Notice";
import { useAuth } from "@/lib/AuthContext";
import { api, apiBlob } from "@/lib/api";
import { useApiData } from "@/lib/useApiData";
import Chip from "@/components/ui/Chip";
import { formatDate, formatIST } from "@/lib/dates";
import { SUSPENSION_DAYS } from "@/lib/suspension";

export default function AdminPage() {
  const { profile } = useAuth();
  return (
    <PageShell center={profile?.isAdmin ? "admin" : "not allowed"}>
      <SignInGate>
        <AdminArea />
      </SignInGate>
    </PageShell>
  );
}

// Anyone who isn't an admin gets a plain page. The admin parts below are never
// mounted for them, so nothing from /api/admin is even requested.
function AdminArea() {
  const { profile } = useAuth();
  if (!profile.isAdmin) {
    return (
      <div className="py-10">
        <FitHeading max={46}>not allowed</FitHeading>
        <p className="font-bold mt-3">This page is for admins only.</p>
        <Link href="/" className="underline font-accent uppercase text-sm mt-4 inline-block">
          back home
        </Link>
      </div>
    );
  }
  return <AdminTools />;
}

function AdminTools() {
  const reports = useApiData("/admin/reports", { refreshMs: 60000 });
  const open = (reports.data || []).filter((r) => r.status === "open").length;
  return (
    <>
      <PageTitle title="admin">check safety reports, colleges and student ID photos.</PageTitle>
      <a
        href="#reports"
        className={`${open > 0 ? "bg-pink" : "bg-paper"} border-4 border-ink px-4 py-3 mb-8 flex flex-wrap items-center justify-between gap-2 no-underline text-ink`}
        style={{ boxShadow: "6px 6px 0 #000000" }}
      >
        <span className="font-accent text-xl uppercase">
          {open} open {open === 1 ? "report" : "reports"}
        </span>
        <span className="font-mono text-xs uppercase">{open > 0 ? "someone reported a rider. read them below ↓" : "nothing waiting"}</span>
      </a>
      <Reports state={reports} />
      <Colleges />
      <Verifications />
      <AuditTrail />
    </>
  );
}

// Who did what in this admin area, newest first.
function AuditTrail() {
  const { data, error } = useApiData("/admin/audit");
  return (
    <section className="mt-10">
      <h2 className="font-accent text-xl uppercase mb-1">recent admin actions</h2>
      <p className="font-mono text-xs uppercase mb-4">the latest 100. nothing here can be edited.</p>
      {!data ? (
        <Notice kind="info">{error || "loading…"}</Notice>
      ) : data.length === 0 ? (
        <p className="font-mono text-xs uppercase border-[3px] border-dashed border-ink p-6 text-center">nothing yet.</p>
      ) : (
        <ul className="border-[3px] border-ink">
          {data.map((a) => (
            <li key={a.id} className="px-3 py-2.5 border-b-[3px] border-ink last:border-b-0 bg-paper">
              <p className="font-bold text-sm">
                {a.who} {a.text} {a.target}
                {a.note && <span className="font-normal"> ({a.note})</span>}
              </p>
              <p className="font-mono text-[10px] uppercase mt-0.5">{istTime(a.at)} IST</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const istTime = (iso) =>
  new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

// Safety reports from riders. Open ones first. "Mark reviewed" moves one down; "Reopen" brings it back.
function Reports({ state: { data, error, reload } }) {
  // When someone arrives from the notification (/admin#reports), scroll once the list has loaded.
  useEffect(() => {
    if (data && window.location.hash === "#reports") document.getElementById("reports")?.scrollIntoView();
  }, [data]);

  return (
    <section id="reports" className="mb-10 scroll-mt-4">
      <h2 className="font-accent text-xl uppercase mb-3">safety reports</h2>
      {!data ? (
        <Notice kind="info">{error || "loading…"}</Notice>
      ) : data.length === 0 ? (
        <p className="font-mono text-xs uppercase border-[3px] border-dashed border-ink p-6 text-center">no reports yet.</p>
      ) : (
        <div className="flex flex-col gap-6">
          {data.map((r) => (
            <ReportCard key={r.id} report={r} onChanged={reload} />
          ))}
        </div>
      )}
    </section>
  );
}

function ReportCard({ report: r, onChanged }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const isOpen = r.status === "open";

  async function setStatus(status) {
    setBusy(true);
    setError(null);
    try {
      await api(`/admin/reports/${r.id}`, { method: "PATCH", body: { status } });
      onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const suspendedUntil = r.reported.suspendedUntil ? new Date(r.reported.suspendedUntil) : null;
  const repeat = r.reported.distinctReporters >= 2;

  async function suspend(lift) {
    if (!lift && !window.confirm(`Suspend ${r.reported.name} for ${SUSPENSION_DAYS} days? They will be taken out of their rides and can't post or join until then.`)) return;
    setBusy(true);
    setError(null);
    try {
      await api(`/admin/users/${r.reported.id}/${lift ? "lift-suspension" : "suspend"}`, { method: "POST" });
      onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel color={isOpen ? "yellow" : "paper"}>
      {repeat && (
        <p className="bg-pink border-[3px] border-ink px-3 py-2 mb-3 font-accent uppercase text-sm tracking-[0.04em]">
          {r.reported.distinctReporters} people reported this person
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Chip color={isOpen ? "pink" : "paper"}>{isOpen ? "open" : "reviewed"}</Chip>
        <Chip color="ink">{r.reasonLabel}</Chip>
        {suspendedUntil && <Chip color="blue">suspended until {formatIST(suspendedUntil)}</Chip>}
        <span className="font-mono text-xs uppercase">{istTime(r.createdAt)} IST</span>
      </div>
      <p className="font-bold text-lg mt-3">
        {r.reporter.name} reported {r.reported.name}
      </p>
      <p className="font-mono text-xs uppercase mt-1 leading-[1.6]">
        {r.reported.name} has {r.reported.totalReports} {r.reported.totalReports === 1 ? "report" : "reports"} in total
        <br />
        reporter {r.reporter.email} · reported {r.reported.email}
        <br />
        {r.ride ? `ride: ${formatDate(r.ride.date)} · ${r.ride.earliest}–${r.ride.latest} · ${r.ride.status} (group …${r.groupId.slice(-6)})` : "ride: not linked to a group"}
      </p>
      <p className="font-bold mt-3 border-[3px] border-ink bg-paper text-ink p-3 whitespace-pre-wrap break-words">
        {r.details || <span className="font-normal">no details given.</span>}
      </p>
      <div className="flex gap-3 mt-4 flex-wrap">
        <SmallButton color={isOpen ? "pink" : "paper"} onClick={() => setStatus(isOpen ? "reviewed" : "open")} disabled={busy}>
          {isOpen ? "Mark reviewed" : "Reopen"}
        </SmallButton>
        {suspendedUntil ? (
          <SmallButton color="paper" onClick={() => suspend(true)} disabled={busy}>
            Lift suspension
          </SmallButton>
        ) : (
          <SmallButton color="blue" onClick={() => suspend(false)} disabled={busy}>
            Suspend for {SUSPENSION_DAYS} days
          </SmallButton>
        )}
      </div>
      <Notice>{error}</Notice>
    </Panel>
  );
}

function Colleges() {
  const { data, error, reload } = useApiData("/admin/colleges?status=pending");

  if (!data) return error ? <Notice>{error}</Notice> : null;
  return (
    <section className="mb-10">
      <h2 className="font-accent text-xl uppercase mb-3">colleges ({data.length})</h2>
      {data.length === 0 ? (
        <p className="font-mono text-xs uppercase">no new colleges to check.</p>
      ) : (
        <div className="flex flex-col gap-6">
          {data.map((c) => (
            <PendingCollege key={c.id} college={c} onDone={reload} />
          ))}
        </div>
      )}
    </section>
  );
}

function PendingCollege({ college, onDone }) {
  const [merging, setMerging] = useState(false);
  const [error, setError] = useState(null);

  async function decide(action, body) {
    try {
      await api(`/admin/colleges/${college.id}/${action}`, { method: "POST", body });
      onDone();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Panel>
      <p className="font-bold text-lg">
        {college.name}
        {college.city && <span className="font-normal">, {college.city}</span>}
      </p>
      <p className="font-mono text-xs uppercase mt-1 leading-[1.6]">
        added by {college.addedBy ? `${college.addedBy.name} (${college.addedBy.email})` : "someone"} · {college.people}{" "}
        {college.people === 1 ? "person uses" : "people use"} it
        <br />
        <a
          className="underline"
          target="_blank"
          rel="noreferrer"
          href={`https://www.openstreetmap.org/?mlat=${college.lat}&mlon=${college.lng}#map=16/${college.lat}/${college.lng}`}
        >
          see on map
        </a>
      </p>
      <div className="flex gap-3 mt-4 flex-wrap">
        <SmallButton color="pink" onClick={() => decide("approve")}>
          Approve
        </SmallButton>
        <SmallButton color="yellow" onClick={() => setMerging(!merging)}>
          Merge into…
        </SmallButton>
        <SmallButton color="paper" onClick={() => decide("reject")}>
          Reject
        </SmallButton>
      </div>
      {merging && <MergeSearch onPick={(into) => decide("merge", { intoId: into.id })} />}
      <div className="mt-2">
        <Notice>{error}</Notice>
      </div>
    </Panel>
  );
}

// Find an approved college to merge into.
function MergeSearch({ onPick }) {
  const [query, setQuery] = useState("");
  const [found, setFound] = useState({ q: null, items: [] });

  useEffect(() => {
    let ignore = false;
    const timer = setTimeout(async () => {
      const items = await api(`/colleges?q=${encodeURIComponent(query.trim())}`).catch(() => []);
      if (!ignore) setFound({ q: query, items: items.filter((c) => c.status === "approved") });
    }, 250);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [query]);

  return (
    <div className="mt-4">
      <input
        autoFocus
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search the college it duplicates"
        className="border-[3px] border-ink bg-paper px-3 py-2 font-bold text-base outline-none w-full"
      />
      <ul className="border-[3px] border-t-0 border-ink bg-paper max-h-56 overflow-y-auto">
        {found.q !== query && <li className="px-3 py-2 font-mono text-xs uppercase">searching…</li>}
        {found.q === query && found.items.length === 0 && <li className="px-3 py-2 font-mono text-xs uppercase">no match</li>}
        {found.items.map((c) => (
          <li
            key={c.id}
            onClick={() => onPick(c)}
            className="px-3 py-2.5 font-bold text-sm cursor-pointer hover:bg-yellow border-b-[3px] border-ink last:border-b-0"
          >
            {c.name}
            {c.city && <span className="font-normal">, {c.city}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

const QUICK_REASONS = ["photo is blurry", "can't read the ID", "not a college ID", "name doesn't match your profile"];

function timeAgo(iso) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins} min ago`;
  if (mins < 60 * 24) return `${Math.round(mins / 60)} h ago`;
  return `${Math.round(mins / 1440)} days ago`;
}

// The review queue: oldest first. Rejecting needs a reason, which the person sees.
function Verifications() {
  const { data, error, reload } = useApiData("/admin/verifications");

  if (!data) return <Notice kind="info">{error || "loading…"}</Notice>;
  return (
    <section>
      <h2 className="font-accent text-xl uppercase mb-1">student ID photos waiting ({data.length})</h2>
      <p className="font-mono text-xs uppercase mb-4">oldest first. the person is told the result here in the app.</p>
      {data.length === 0 ? (
        <p className="font-mono text-xs uppercase border-[3px] border-dashed border-ink p-6 text-center">nobody is waiting. all caught up.</p>
      ) : (
        <div className="flex flex-col gap-6">
          {data.map((p) => (
            <Pending key={p.userId} person={p} onDone={reload} />
          ))}
        </div>
      )}
    </section>
  );
}

function Pending({ person, onDone }) {
  const [photoUrl, setPhotoUrl] = useState(null);
  const [error, setError] = useState(null);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  // The photo needs the admin's token, so fetch it as a blob.
  useEffect(() => {
    let url;
    let ignore = false;
    apiBlob(`/admin/verifications/${person.userId}/photo`).then(
      (blob) => {
        url = URL.createObjectURL(blob);
        if (!ignore) setPhotoUrl(url);
      },
      (err) => !ignore && setError(err.message)
    );
    return () => {
      ignore = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [person.userId]);

  async function decide(action, body) {
    setBusy(true);
    setError(null);
    try {
      await api(`/admin/verifications/${person.userId}/${action}`, { method: "POST", body });
      onDone();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  const reasonOk = reason.trim().length >= 3;

  return (
    <Panel>
      <p className="font-bold text-lg">{person.name}</p>
      <p className="font-mono text-xs uppercase mt-1 leading-[1.6]">
        {person.email}
        <br />
        {person.college || "no college given"} · sent {timeAgo(person.sentAt)}
      </p>
      {photoUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photoUrl} alt={`ID photo of ${person.name}`} className="border-4 border-ink mt-4 max-h-[420px] max-w-full" />
      )}

      {!rejecting ? (
        <div className="flex gap-3 mt-4 flex-wrap">
          <SmallButton color="pink" onClick={() => decide("approve")} disabled={busy}>
            Approve
          </SmallButton>
          <SmallButton color="paper" onClick={() => setRejecting(true)} disabled={busy}>
            Reject…
          </SmallButton>
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-3">
          <label className="font-accent text-sm uppercase tracking-[0.06em]" htmlFor={`reason-${person.userId}`}>
            Why? (the person sees this)
          </label>
          <div className="flex flex-wrap gap-2">
            {QUICK_REASONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setReason(r)}
                className="border-2 border-ink bg-paper font-mono text-[11px] uppercase px-2 py-1 cursor-pointer hover:bg-yellow"
              >
                {r}
              </button>
            ))}
          </div>
          <input
            id={`reason-${person.userId}`}
            value={reason}
            maxLength={200}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. photo is blurry, please retake it"
            className="border-[3px] border-ink bg-paper px-3 py-2 font-bold text-base outline-none"
          />
          <div className="flex gap-3 items-center flex-wrap">
            <SmallButton color="pink" onClick={() => decide("reject", { reason })} disabled={busy || !reasonOk}>
              Send rejection
            </SmallButton>
            <SmallButton color="paper" onClick={() => setRejecting(false)} disabled={busy}>
              Back
            </SmallButton>
            {!reasonOk && <span className="font-mono text-xs uppercase">write a reason first</span>}
          </div>
        </div>
      )}
      <div className="mt-2">
        <Notice>{error}</Notice>
      </div>
    </Panel>
  );
}
