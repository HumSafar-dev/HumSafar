"use client";

import { useEffect, useState } from "react";
import AddressAutocomplete from "./AddressAutocomplete";
import BrutalInput from "./brutal/BrutalInput";
import BrutalSelect from "./brutal/BrutalSelect";
import BrutalCheckField from "./brutal/BrutalCheckField";
import BrutalRadioPill from "./brutal/BrutalRadioPill";
import BrutalButton from "./brutal/BrutalButton";
import Notice from "./ui/Notice";
import { MODES } from "@/lib/constants";
import { dateForWindow, defaultRideDate, formatDate, todayIST } from "@/lib/dates";

const DAYS = [
  [1, "Mon"],
  [2, "Tue"],
  [3, "Wed"],
  [4, "Thu"],
  [5, "Fri"],
  [6, "Sat"],
  [0, "Sun"],
];

// A function, so the date is worked out when the form opens (and again after each
// submit), not once when the page script loads.
const makeInitialState = () => ({
  role: "joining",
  mode: "cab",
  sameGenderOnly: false,
  detourOk: false,
  date: defaultRideDate(),
  earliest: "",
  latest: "",
  seats: 1,
  repeatDays: [],
});

// Collects a ride request. Calls onSubmit with the shape the API expects:
// { role, mode, seats, sameGenderOnly, detourOk, src, dst, date, earliest, latest, repeatDays }
export default function RequestForm({ onSubmit, onFieldsChange, blockedReason }) {
  const [fields, setFields] = useState(makeInitialState);
  const [dateTouched, setDateTouched] = useState(false);
  const [movedNote, setMovedNote] = useState(false);
  const [src, setSrc] = useState(null);
  const [dst, setDst] = useState(null);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Lets the page show live filter chips; doesn't affect the form itself.
  useEffect(() => {
    onFieldsChange?.(fields);
  }, [fields, onFieldsChange]);

  function update(key, value) {
    setFields((f) => ({ ...f, [key]: value }));
  }

  // The date starts on today. If the window they type has already passed today
  // and they never picked a date themselves, move to tomorrow and say so.
  function updateTime(key, value) {
    const next = { ...fields, [key]: value };
    if (!dateTouched) {
      const moved = dateForWindow(next.date, next.latest || next.earliest);
      if (moved !== next.date) {
        next.date = moved;
        setMovedNote(true);
      }
    }
    setFields(next);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    if (!src || !dst) return setError("Pick a pickup and drop-off from the suggestions list.");
    if (!fields.earliest || !fields.latest) return setError("Set both an earliest and latest time.");
    if (fields.latest < fields.earliest) return setError("Latest time can't be before earliest time.");

    setSubmitting(true);
    try {
      await onSubmit({
        role: fields.role,
        mode: fields.mode,
        seats: fields.role === "offering" && fields.mode !== "walk" ? Number(fields.seats) : 0,
        sameGenderOnly: fields.sameGenderOnly,
        detourOk: fields.detourOk,
        src,
        dst,
        date: fields.date,
        earliest: fields.earliest,
        latest: fields.latest,
        repeatDays: fields.repeatDays,
      });
      setFields((f) => ({ ...makeInitialState(), mode: f.mode, role: f.role }));
      setDateTouched(false);
      setMovedNote(false);
      setSrc(null);
      setDst(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function toggleDay(day) {
    update("repeatDays", fields.repeatDays.includes(day) ? fields.repeatDays.filter((d) => d !== day) : [...fields.repeatDays, day]);
  }

  const askSeats = fields.role === "offering" && fields.mode !== "walk";

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-[18px]">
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
        <BrutalSelect label="Mode of travel" fill="blue" value={fields.mode} onChange={(e) => update("mode", e.target.value)}>
          {MODES.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </BrutalSelect>
        <BrutalCheckField
          label="Same gender only"
          checked={fields.sameGenderOnly}
          onChange={(e) => update("sameGenderOnly", e.target.checked)}
        />
      </div>

      <BrutalCheckField
        label="Flexible on exact pickup (up to 2.5 km)"
        checked={fields.detourOk}
        onChange={(e) => update("detourOk", e.target.checked)}
      />

      <AddressAutocomplete label="Pickup" placeholder="Where are you starting from?" value={src} onSelect={setSrc} required />
      <AddressAutocomplete label="Drop-off" placeholder="Where are you headed?" value={dst} onSelect={setDst} required />

      <div
        className="grid gap-4"
        style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 150px), 1fr))" }}
      >
        <BrutalInput
          label="Date"
          type="date"
          required
          min={todayIST()}
          value={fields.date}
          onChange={(e) => {
            setDateTouched(true);
            setMovedNote(false);
            update("date", e.target.value);
          }}
        />
        <BrutalInput label="Earliest time" type="time" required value={fields.earliest} onChange={(e) => updateTime("earliest", e.target.value)} />
        <BrutalInput label="Latest time" type="time" required value={fields.latest} onChange={(e) => updateTime("latest", e.target.value)} />
      </div>
      <p className="font-mono text-[11px] uppercase tracking-[0.04em] -mt-2.5" data-testid="date-hint">
        {movedNote ? "Today's time window has passed, so this is set for tomorrow. " : ""}
        Riding on {formatDate(fields.date)} (India time)
      </p>

      {askSeats && (
        <BrutalInput
          label="Seats you can offer"
          type="number"
          min={1}
          max={3}
          required
          value={fields.seats}
          onChange={(e) => update("seats", e.target.value)}
          className="w-[140px]"
        />
      )}

      <div className="flex flex-col gap-[9px]">
        <label className="font-accent text-sm tracking-[0.06em] uppercase">Usual ride? Repeat on</label>
        <div className="flex flex-wrap gap-2">
          {DAYS.map(([day, label]) => (
            <button
              key={day}
              type="button"
              onClick={() => toggleDay(day)}
              className={`border-[3px] border-ink px-3 py-2 font-bold text-sm cursor-pointer ${fields.repeatDays.includes(day) ? "bg-yellow" : "bg-paper"}`}
            >
              {label}
            </button>
          ))}
        </div>
        {fields.repeatDays.length > 0 && (
          <p className="font-mono text-[11px] uppercase">we&apos;ll post this request for you each of those days, and tell you when a match appears.</p>
        )}
      </div>

      <Notice>{error}</Notice>

      <BrutalButton type="submit" size="submit" fullWidth disabled={submitting || !!blockedReason}>
        {submitting ? "Submitting…" : "Submit request"}
      </BrutalButton>
      {blockedReason && <p className="font-mono text-xs uppercase tracking-[0.05em]">{blockedReason}</p>}
    </form>
  );
}
