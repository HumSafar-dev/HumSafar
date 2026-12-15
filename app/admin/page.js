"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import PageShell, { PageTitle } from "@/components/PageShell";
import SignInGate from "@/components/SignInGate";
import Panel from "@/components/ui/Panel";
import SmallButton from "@/components/ui/SmallButton";
import Notice from "@/components/ui/Notice";
import { useAuth } from "@/lib/AuthContext";
import { api, apiBlob } from "@/lib/api";
import { useApiData } from "@/lib/useApiData";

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
        <h1 className="font-display font-bold lowercase" style={{ fontSize: "46px", lineHeight: 0.9, letterSpacing: "-0.03em" }}>
          not allowed
        </h1>
        <p className="font-bold mt-3">This page is for admins only.</p>
        <Link href="/" className="underline font-accent uppercase text-sm mt-4 inline-block">
          back home
        </Link>
      </div>
    );
  }
  return (
    <>
      <PageTitle title="admin">approve colleges and student ID photos.</PageTitle>
      <Colleges />
      <Verifications />
    </>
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

function Verifications() {
  const { data, error, reload } = useApiData("/admin/verifications");

  if (!data) return <Notice kind="info">{error || "loading…"}</Notice>;
  if (data.length === 0) return <p className="font-mono text-xs uppercase">nobody is waiting for ID approval.</p>;

  return (
    <section>
      <h2 className="font-accent text-xl uppercase mb-3">student IDs ({data.length})</h2>
      <div className="flex flex-col gap-6">
        {data.map((p) => (
          <Pending key={p.userId} person={p} onDone={reload} />
        ))}
      </div>
    </section>
  );
}

function Pending({ person, onDone }) {
  const [photoUrl, setPhotoUrl] = useState(null);
  const [error, setError] = useState(null);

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

  async function decide(action) {
    try {
      await api(`/admin/verifications/${person.userId}/${action}`, { method: "POST" });
      onDone();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Panel>
      <p className="font-bold text-lg">{person.name}</p>
      <p className="font-mono text-xs uppercase mt-1">
        {person.email} · {person.college || "no college given"}
      </p>
      {photoUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photoUrl} alt={`ID of ${person.name}`} className="border-4 border-ink mt-4 max-h-[320px]" />
      )}
      <div className="flex gap-3 mt-4">
        <SmallButton color="pink" onClick={() => decide("approve")}>
          Approve
        </SmallButton>
        <SmallButton color="paper" onClick={() => decide("reject")}>
          Reject
        </SmallButton>
      </div>
      <div className="mt-2">
        <Notice>{error}</Notice>
      </div>
    </Panel>
  );
}
