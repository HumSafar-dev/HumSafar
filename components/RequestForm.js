"use client";

import { useEffect, useState } from "react";
import AddressAutocomplete from "./AddressAutocomplete";
import BrutalInput from "./brutal/BrutalInput";
import BrutalSelect from "./brutal/BrutalSelect";
import BrutalCheckField from "./brutal/BrutalCheckField";
import BrutalRadioPill from "./brutal/BrutalRadioPill";
import BrutalButton from "./brutal/BrutalButton";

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

export default function RequestForm({ onSubmit, onFieldsChange }) {
  const [fields, setFields] = useState(initialState);
  const [source, setSource] = useState(null);
  const [destination, setDestination] = useState(null);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Reports live field state upward for display purposes only (e.g. the
  // find-ride page's filter-tag row) -- does not affect fields/validation.
  useEffect(() => {
    onFieldsChange?.(fields);
  }, [fields, onFieldsChange]);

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
    <form onSubmit={handleSubmit} className="flex flex-col gap-[18px]">
      <BrutalInput
        label="Name"
        type="text"
        required
        value={fields.name}
        onChange={(e) => update("name", e.target.value)}
      />

      <div
        className="grid gap-4"
        style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 170px), 1fr))" }}
      >
        <BrutalSelect
          label="Gender"
          fill="yellow"
          value={fields.gender}
          onChange={(e) => update("gender", e.target.value)}
        >
          <option value="F">Female</option>
          <option value="M">Male</option>
          <option value="O">Other</option>
        </BrutalSelect>
        <BrutalCheckField
          label="Match same gender only"
          checked={fields.sameGenderOnly}
          onChange={(e) => update("sameGenderOnly", e.target.checked)}
        />
      </div>

      <div className="flex flex-col gap-[9px]">
        <label className="font-accent text-sm tracking-[0.06em] uppercase">I am</label>
        <div className="flex flex-wrap gap-3">
          <BrutalRadioPill
            name="role"
            label="Offering a ride"
            checked={fields.role === "offering"}
            onChange={() => update("role", "offering")}
          />
          <BrutalRadioPill
            name="role"
            label="Looking to join"
            checked={fields.role === "joining"}
            onChange={() => update("role", "joining")}
          />
        </div>
      </div>

      <div
        className="grid gap-4"
        style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 170px), 1fr))" }}
      >
        <BrutalSelect
          label="Mode of travel"
          fill="blue"
          value={fields.mode}
          onChange={(e) => update("mode", e.target.value)}
        >
          {MODES.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </BrutalSelect>
        <BrutalCheckField
          label="Flexible on exact pickup point"
          checked={fields.flexiblePickup}
          onChange={(e) => update("flexiblePickup", e.target.checked)}
        />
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

      <div
        className="grid gap-4"
        style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 150px), 1fr))" }}
      >
        <BrutalInput
          label="Earliest time"
          type="time"
          required
          value={fields.earliestTime}
          onChange={(e) => update("earliestTime", e.target.value)}
        />
        <BrutalInput
          label="Latest time"
          type="time"
          required
          value={fields.latestTime}
          onChange={(e) => update("latestTime", e.target.value)}
        />
      </div>

      {fields.role === "offering" && (
        <BrutalInput
          label="Seats available"
          type="number"
          min={1}
          max={8}
          required
          value={fields.seats}
          onChange={(e) => update("seats", e.target.value)}
          className="w-[110px]"
        />
      )}

      {error && (
        <p className="font-mono text-xs uppercase tracking-[0.05em] text-pink">{error}</p>
      )}

      <BrutalButton type="submit" size="submit" fullWidth disabled={submitting}>
        {submitting ? "Submitting…" : "Submit request"}
      </BrutalButton>
    </form>
  );
}
