"use client";

import { useState } from "react";
import AddressAutocomplete from "./AddressAutocomplete";

const MODES = [
  { value: "walk", label: "Walk" },
  { value: "two-wheeler", label: "Two-wheeler" },
  { value: "shared-auto", label: "Shared auto" },
  { value: "cab", label: "Cab (Rapido / Uber)" },
];

function timeToMinutes(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

const initialState = {
  name: "",
  gender: "F",
  sameGenderOnly: false,
  role: "joining",
  mode: "two-wheeler",
  flexiblePickup: false,
  earliestTime: "",
  latestTime: "",
  seats: 1,
};

export default function RequestForm({ onSubmit }) {
  const [fields, setFields] = useState(initialState);
  const [source, setSource] = useState(null);
  const [destination, setDestination] = useState(null);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  function update(key, value) {
    setFields((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    if (!source || !destination) {
      setError("Pick a source and destination from the suggestions list.");
      return;
    }
    if (!fields.earliestTime || !fields.latestTime) {
      setError("Set both an earliest and latest travel time.");
      return;
    }
    if (
      timeToMinutes(fields.latestTime) < timeToMinutes(fields.earliestTime)
    ) {
      setError("Latest time can't be before earliest time.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        name: fields.name.trim(),
        gender: fields.gender,
        sameGenderOnly: fields.sameGenderOnly,
        role: fields.role,
        mode: fields.mode,
        flexiblePickup: fields.flexiblePickup,
        source: { lat: source.lat, lng: source.lng, label: source.label },
        destination: {
          lat: destination.lat,
          lng: destination.lng,
          label: destination.label,
        },
        earliestTime: timeToMinutes(fields.earliestTime),
        latestTime: timeToMinutes(fields.latestTime),
        seats: fields.role === "offering" ? Number(fields.seats) : null,
      });
      setFields(initialState);
      setSource(null);
      setDestination(null);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium">Name</label>
        <input
          type="text"
          required
          value={fields.name}
          onChange={(e) => update("name", e.target.value)}
          className="rounded-md border border-black/15 dark:border-white/20 px-3 py-2 bg-transparent"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Gender</label>
          <select
            value={fields.gender}
            onChange={(e) => update("gender", e.target.value)}
            className="rounded-md border border-black/15 dark:border-white/20 px-3 py-2 bg-transparent"
          >
            <option value="F">Female</option>
            <option value="M">Male</option>
            <option value="O">Other</option>
          </select>
        </div>
        <div className="flex items-end pb-2">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={fields.sameGenderOnly}
              onChange={(e) => update("sameGenderOnly", e.target.checked)}
            />
            Match same gender only
          </label>
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium">I am</label>
        <div className="flex gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="role"
              checked={fields.role === "offering"}
              onChange={() => update("role", "offering")}
            />
            Offering a ride
          </label>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="role"
              checked={fields.role === "joining"}
              onChange={() => update("role", "joining")}
            />
            Looking to join
          </label>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Mode of travel</label>
          <select
            value={fields.mode}
            onChange={(e) => update("mode", e.target.value)}
            className="rounded-md border border-black/15 dark:border-white/20 px-3 py-2 bg-transparent"
          >
            {MODES.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end pb-2">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={fields.flexiblePickup}
              onChange={(e) => update("flexiblePickup", e.target.checked)}
            />
            Flexible on exact pickup point
          </label>
        </div>
      </div>

      <AddressAutocomplete
        label="Source"
        placeholder="Where are you starting from?"
        value={source}
        onSelect={setSource}
        required
      />
      <AddressAutocomplete
        label="Destination"
        placeholder="Where are you headed?"
        value={destination}
        onSelect={setDestination}
        required
      />

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Earliest time</label>
          <input
            type="time"
            required
            value={fields.earliestTime}
            onChange={(e) => update("earliestTime", e.target.value)}
            className="rounded-md border border-black/15 dark:border-white/20 px-3 py-2 bg-transparent"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Latest time</label>
          <input
            type="time"
            required
            value={fields.latestTime}
            onChange={(e) => update("latestTime", e.target.value)}
            className="rounded-md border border-black/15 dark:border-white/20 px-3 py-2 bg-transparent"
          />
        </div>
      </div>

      {fields.role === "offering" && (
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Seats available</label>
          <input
            type="number"
            min={1}
            max={8}
            required
            value={fields.seats}
            onChange={(e) => update("seats", e.target.value)}
            className="rounded-md border border-black/15 dark:border-white/20 px-3 py-2 bg-transparent w-24"
          />
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="rounded-full bg-emerald-600 text-white font-semibold py-2.5 hover:bg-emerald-700 transition-colors disabled:opacity-50"
      >
        {submitting ? "Submitting…" : "Submit request"}
      </button>
    </form>
  );
}
