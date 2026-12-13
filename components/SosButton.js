"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import SmallButton from "./ui/SmallButton";
import Notice from "./ui/Notice";

// Emergency help during a ride: call 112, and share your location with the group.
export default function SosButton({ groupId }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);

  function shareLocation() {
    setError(null);
    setStatus("finding your location…");
    if (!navigator.geolocation) {
      setStatus(null);
      return setError("This browser can't share location.");
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          await api(`/groups/${groupId}/sos`, {
            method: "POST",
            body: { lat: pos.coords.latitude, lng: pos.coords.longitude },
          });
          setStatus("Location sent to your group chat.");
        } catch (err) {
          setStatus(null);
          setError(err.message);
        }
      },
      () => {
        setStatus(null);
        setError("Couldn't get your location. Allow location access and try again.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  if (!open) {
    return (
      <SmallButton color="pink" onClick={() => setOpen(true)}>
        SOS
      </SmallButton>
    );
  }

  return (
    <div className="border-4 border-ink bg-pink p-4 flex flex-col gap-3" style={{ boxShadow: "6px 6px 0 #000000" }}>
      <p className="font-accent uppercase text-lg">in trouble?</p>
      <a
        href="tel:112"
        className="bg-paper border-[3px] border-ink font-accent uppercase text-center px-4 py-3 text-lg"
        style={{ boxShadow: "4px 4px 0 #000000" }}
      >
        call 112
      </a>
      <SmallButton color="yellow" onClick={shareLocation}>
        Share my location with the group
      </SmallButton>
      {status && <Notice kind="info">{status}</Notice>}
      <Notice>{error}</Notice>
      <button className="underline font-mono text-[11px] uppercase cursor-pointer self-start" onClick={() => setOpen(false)}>
        close
      </button>
    </div>
  );
}
