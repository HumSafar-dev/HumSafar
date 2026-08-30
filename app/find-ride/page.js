"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import RequestForm from "@/components/RequestForm";
import SignInGate from "@/components/SignInGate";
import { getRoadDistanceKm } from "@/lib/geo";
import { matchRequests } from "@/lib/matching";

// Leaflet touches `window` on import, so it can only run client-side.
const MapView = dynamic(() => import("@/components/MapView"), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full flex items-center justify-center text-sm text-[var(--foreground)]/50">
      Loading map…
    </div>
  ),
});

const RATE_PER_KM = 18;
const MY_REQUEST_KEY = "humsafar_my_request_id";

function fareFor(distanceKm) {
  return distanceKm != null ? distanceKm * RATE_PER_KM : null;
}

export default function FindRidePage() {
  // TODO: replace with subscribeToRequests() from lib/firestoreRequests.js
  // once a real Firebase config is supplied. Local state stands in for the
  // Firestore-backed live collection until then.
  const [requests, setRequests] = useState([]);
  const [myRequestId, setMyRequestId] = useState(null);
  const [formError, setFormError] = useState(null);

  useEffect(() => {
    setMyRequestId(localStorage.getItem(MY_REQUEST_KEY));
  }, []);

  async function handleSubmit(requestData) {
    setFormError(null);
    const distanceKm = await getRoadDistanceKm(
      requestData.source,
      requestData.destination
    );
    if (distanceKm == null) {
      setFormError(
        "Couldn't reach the route-distance service (OSRM) — try again in a moment."
      );
      return;
    }

    const id =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `req_${Date.now()}_${Math.random().toString(36).slice(2)}`;

    const newRequest = { ...requestData, id, distanceKm };
    setRequests((prev) => [...prev, newRequest]);
    localStorage.setItem(MY_REQUEST_KEY, id);
    setMyRequestId(id);
  }

  function handleCancel() {
    setRequests((prev) => prev.filter((r) => r.id !== myRequestId));
    localStorage.removeItem(MY_REQUEST_KEY);
    setMyRequestId(null);
  }

  const { groups, unmatched } = matchRequests(requests);
  const mine = requests.find((r) => r.id === myRequestId);

  return (
    <main className="flex-1 flex flex-col lg:flex-row gap-6 p-6">
      <section className="lg:w-[420px] flex flex-col gap-6 overflow-y-auto">
        <div>
          <h1 className="text-2xl font-bold">Find a ride</h1>
          <p className="text-sm text-[var(--foreground)]/60">
            Submit a request, and we'll match you with someone nearby headed
            the same way.
          </p>
        </div>

        {mine && (
          <div className="rounded-md border border-emerald-600/30 bg-emerald-600/10 px-4 py-3 flex items-center justify-between gap-3">
            <span className="text-sm">
              You have an active request as <strong>{mine.name}</strong>.
            </span>
            <button
              onClick={handleCancel}
              className="text-sm font-medium text-red-600 hover:underline shrink-0"
            >
              Cancel
            </button>
          </div>
        )}

        <SignInGate>
          {mine ? (
            <p className="text-sm text-[var(--foreground)]/60 py-4">
              You already have an active request. Cancel it above to submit
              a new one.
            </p>
          ) : (
            <>
              <RequestForm onSubmit={handleSubmit} />
              {formError && (
                <p className="text-sm text-red-600 mt-2">{formError}</p>
              )}
            </>
          )}
        </SignInGate>

        <ResultsPanel groups={groups} unmatched={unmatched} myRequestId={myRequestId} />
      </section>

      <section className="flex-1 min-h-[400px] lg:min-h-0">
        <MapView requests={requests} />
      </section>
    </main>
  );
}

function ResultsPanel({ groups, unmatched, myRequestId }) {
  if (groups.length === 0 && unmatched.length === 0) {
    return (
      <p className="text-sm text-[var(--foreground)]/50 py-8 text-center border border-dashed border-black/10 dark:border-white/10 rounded-lg">
        No requests yet. Be the first to submit one.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">Matches</h2>
      {groups.length === 0 && (
        <p className="text-sm text-[var(--foreground)]/50">
          No matched groups yet.
        </p>
      )}
      {groups.map((g) => {
        const totalFare = fareFor(g.offering.distanceKm);
        const groupSize = 1 + g.joiners.length;
        const splitFare = totalFare != null ? totalFare / groupSize : null;
        return (
          <div
            key={g.offering.id}
            className="rounded-lg border border-black/10 dark:border-white/10 p-4"
          >
            <p className="font-medium">
              {g.offering.name} ({g.offering.mode}) + {g.joiners.length} rider
              {g.joiners.length === 1 ? "" : "s"}
            </p>
            <ul className="text-sm text-[var(--foreground)]/70 mt-1 list-disc list-inside">
              {g.joiners.map((j) => {
                const solo = fareFor(j.distanceKm);
                const savings =
                  solo != null && splitFare != null ? solo - splitFare : null;
                return (
                  <li key={j.id}>
                    {j.name}
                    {splitFare != null && (
                      <>
                        {" "}
                        — pays ~₹{splitFare.toFixed(0)}
                        {savings != null && savings > 0 && (
                          <> (saves ~₹{savings.toFixed(0)} vs. solo)</>
                        )}
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
            {splitFare != null && (
              <p className="text-xs text-[var(--foreground)]/50 mt-2">
                Trip distance ~{g.offering.distanceKm.toFixed(1)}km · ₹
                {RATE_PER_KM}/km · split {groupSize} ways
              </p>
            )}
          </div>
        );
      })}

      {unmatched.length > 0 && (
        <>
          <h2 className="text-lg font-semibold mt-2">Waiting</h2>
          <ul className="text-sm text-[var(--foreground)]/70 flex flex-col gap-1">
            {unmatched.map((r) => (
              <li
                key={r.id}
                className={r.id === myRequestId ? "font-medium" : ""}
              >
                {r.name} ({r.mode}, {r.role}) — {r.status}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
