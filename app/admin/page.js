"use client";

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
  return (
    <PageShell center="admin">
      <PageTitle title="admin">approve student ID photos.</PageTitle>
      <SignInGate>
        <Verifications />
      </SignInGate>
    </PageShell>
  );
}

function Verifications() {
  const { profile } = useAuth();
  const { data, error, reload } = useApiData(profile.isAdmin ? "/admin/verifications" : null);

  if (!profile.isAdmin) return <Notice>admins only.</Notice>;
  if (!data) return <Notice kind="info">{error || "loading…"}</Notice>;
  if (data.length === 0) return <p className="font-mono text-xs uppercase">nobody is waiting.</p>;

  return (
    <div className="flex flex-col gap-6">
      {data.map((p) => (
        <Pending key={p.userId} person={p} onDone={reload} />
      ))}
    </div>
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
