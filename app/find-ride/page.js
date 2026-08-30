"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import RequestForm from "@/components/RequestForm";
import SignInGate from "@/components/SignInGate";
import { getRoadDistanceKm } from "@/lib/geo";
import { matchRequests } from "@/lib/matching";
import TopBar from "@/components/brutal/TopBar";
import MarqueeStrip from "@/components/brutal/MarqueeStrip";
import StickerTag from "@/components/brutal/StickerTag";
import BrutalButton from "@/components/brutal/BrutalButton";
import ResultCard from "@/components/brutal/ResultCard";
import MapFrame from "@/components/brutal/MapFrame";

// Leaflet touches `window` on import, so it can only run client-side.
const MapView = dynamic(() => import("@/components/MapView"), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full flex items-center justify-center font-mono text-xs uppercase tracking-[0.08em]">
      loading map…
    </div>
  ),
});

const RATE_PER_KM = 18;
const MY_REQUEST_KEY = "humsafar_my_request_id";

const MODE_LABELS = {
  walk: "walk",
  "two-wheeler": "two-wheeler",
  "shared-auto": "shared auto",
  cab: "cab (rapido / uber)",
};

const RESULT_COLORS = ["yellow", "blue", "pink"];
const RESULT_ROTATIONS = [-2.5, 2, -1.5, 3, -3.5];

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
  const [liveFields, setLiveFields] = useState({
    mode: "two-wheeler",
    sameGenderOnly: false,
    flexiblePickup: false,
  });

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
    <main data-brutal className="flex-1 bg-paper text-ink font-sans">
      <TopBar left="humsafar // find a ride" center="ahmedabad" right="split the fare" />

      <div
        className="grid items-start gap-7"
        style={{
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 430px), 1fr))",
          padding: "28px 24px 40px",
        }}
      >
        <section className="flex flex-col gap-[22px]" style={{ minWidth: 0 }}>
          <div>
            <h1
              className="font-display font-bold lowercase"
              style={{ margin: 0, fontSize: "52px", lineHeight: 0.9, letterSpacing: "-0.03em" }}
            >
              find a ride
            </h1>
            <p
              className="font-bold"
              style={{ margin: "10px 0 0", maxWidth: "420px", fontSize: "17px", lineHeight: 1.3 }}
            >
              submit a request, we match you with someone nearby headed the same way.
            </p>
          </div>

          <div className="flex flex-wrap gap-3.5" style={{ padding: "4px 0 2px" }}>
            <StickerTag color="yellow" rotate={-7} variant="accent">
              {MODE_LABELS[liveFields.mode]}
            </StickerTag>
            {liveFields.sameGenderOnly && (
              <StickerTag color="pink" rotate={5} variant="accent">
                same gender only
              </StickerTag>
            )}
            {liveFields.flexiblePickup && (
              <StickerTag color="blue" rotate={-4} variant="accent">
                flexible pickup
              </StickerTag>
            )}
          </div>

          <div className="bg-paper border-4 border-ink p-5" style={{ boxShadow: "10px 10px 0 #000000" }}>
            {mine && (
              <div
                className="bg-yellow border-4 border-ink p-4 flex flex-wrap items-center justify-between gap-3 font-bold text-sm"
                style={{ boxShadow: "6px 6px 0 #000000", marginBottom: "18px" }}
              >
                <span>
                  You have an active request as {mine.name}.
                </span>
                <button onClick={handleCancel} className="underline text-pink cursor-pointer shrink-0">
                  Cancel
                </button>
              </div>
            )}

            <SignInGate>
              {mine ? (
                <p className="font-mono text-xs uppercase tracking-[0.06em] py-4">
                  you already have an active request — cancel it above to submit a new one.
                </p>
              ) : (
                <>
                  <RequestForm onSubmit={handleSubmit} onFieldsChange={setLiveFields} />
                  {formError && (
                    <p className="font-mono text-xs uppercase tracking-[0.05em] text-pink mt-2.5">
                      {formError}
                    </p>
                  )}
                </>
              )}
            </SignInGate>
          </div>

          <MarqueeStrip text="matches • matches • matches • matches • matches" size={15} tracking="0.14em" />

          <ResultsStack groups={groups} unmatched={unmatched} myRequestId={myRequestId} />
        </section>

        <section className="sticky" style={{ top: "20px", minWidth: 0 }}>
          <MapFrame>
            <MapView requests={requests} />
          </MapFrame>
          <p
            className="font-mono text-[11px] tracking-[0.06em] uppercase"
            style={{ margin: "14px 2px 0" }}
          >
            openstreetmap tiles · osrm road distance · ₹{RATE_PER_KM}/km
          </p>
        </section>
      </div>
    </main>
  );
}

function ResultsStack({ groups, unmatched, myRequestId }) {
  if (groups.length === 0 && unmatched.length === 0) {
    return (
      <p
        className="font-mono text-xs uppercase tracking-[0.06em] text-center border-[3px] border-dashed border-ink py-8"
      >
        no requests yet — be the first to submit one.
      </p>
    );
  }

  let cardIndex = 0;

  return (
    <div className="flex flex-col gap-[26px]" style={{ padding: "4px 6px 12px" }}>
      {groups.map((g) => {
        const totalFare = fareFor(g.offering.distanceKm);
        const groupSize = 1 + g.joiners.length;
        const splitFare = totalFare != null ? totalFare / groupSize : null;
        const color = RESULT_COLORS[cardIndex % RESULT_COLORS.length];
        const rotate = RESULT_ROTATIONS[cardIndex % RESULT_ROTATIONS.length];
        cardIndex += 1;

        return (
          <ResultCard
            key={g.offering.id}
            color={color}
            rotate={rotate}
            title={`${g.offering.name} + ${g.joiners.length} rider${
              g.joiners.length === 1 ? "" : "s"
            }`}
            modeChip={MODE_LABELS[g.offering.mode]}
            riders={g.joiners.map((j) => {
              const solo = fareFor(j.distanceKm);
              const savings = solo != null && splitFare != null ? solo - splitFare : null;
              if (splitFare == null) return j.name;
              const savingsText = savings != null && savings > 0 ? ` (saves ~₹${savings.toFixed(0)} vs. solo)` : "";
              return `${j.name} — pays ~₹${splitFare.toFixed(0)}${savingsText}`;
            })}
            footer={
              splitFare != null
                ? `trip ~${g.offering.distanceKm.toFixed(1)}km · ₹${RATE_PER_KM}/km · split ${groupSize} ways`
                : null
            }
          />
        );
      })}

      {unmatched.length > 0 && (
        <ResultCard
          color="pink"
          rotate={RESULT_ROTATIONS[cardIndex % RESULT_ROTATIONS.length]}
          title="Waiting"
          riders={unmatched.map(
            (r) =>
              `${r.name} (${MODE_LABELS[r.mode]}, ${r.role})${r.id === myRequestId ? " — you" : ""} — ${r.status}`
          )}
        />
      )}
    </div>
  );
}
