"use client";

import { useEffect, useId, useRef, useState } from "react";
import { api } from "@/lib/api";
import AddressAutocomplete from "./AddressAutocomplete";
import Chip from "./ui/Chip";
import Notice from "./ui/Notice";
import SmallButton from "./ui/SmallButton";

const DEBOUNCE_MS = 250;

// "Ganpat University, State Highway 41, Kherva, Mehsana, Gujarat, 384012, India"
// -> name "Ganpat University", city "Mehsana" (the part just before the state).
function guessFromLabel(label = "") {
  const parts = label.split(",").map((p) => p.trim());
  const state = parts.findIndex((p) => p === "Gujarat");
  return { name: parts[0] || "", city: state > 1 ? parts[state - 1] : "" };
}

/**
 * Searchable college dropdown.
 * value: { id, name, city, status } or null. onChange gets the same shape (or null).
 * Last option, "My college isn't listed", lets the person find it on the map search.
 */
export default function CollegePicker({ value, onChange, label = "College" }) {
  const listId = useId();
  const inputRef = useRef(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [found, setFound] = useState({ q: null, items: [], error: null });
  const [adding, setAdding] = useState(false); // "isn't listed" flow
  const [place, setPlace] = useState(null); // result picked from the map search, waiting for confirm
  const [draft, setDraft] = useState({ name: "", city: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [note, setNote] = useState(null);

  // Ask the API 250 ms after the person stops typing.
  useEffect(() => {
    if (!open) return;
    let ignore = false;
    const timer = setTimeout(async () => {
      try {
        const items = await api(`/colleges?q=${encodeURIComponent(query.trim())}`);
        if (!ignore) setFound({ q: query, items, error: null });
      } catch (err) {
        if (!ignore) setFound({ q: query, items: [], error: err.message });
      }
    }, DEBOUNCE_MS);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [query, open]);

  const items = found.items;
  const searching = found.q !== query;
  const LAST = items.length; // index of "My college isn't listed"

  function choose(college) {
    onChange(college);
    setOpen(false);
    setQuery("");
    setNote(null);
  }

  function startAdding() {
    setAdding(true);
    setOpen(false);
    setNote(null);
  }

  function pick(i) {
    if (i === LAST) startAdding();
    else if (items[i]) choose(items[i]);
  }

  function onKeyDown(e) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, LAST));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && open) {
      e.preventDefault(); // don't submit the profile form
      pick(Math.min(active, LAST));
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  function onPlace(result) {
    setPlace(result);
    setError(null);
    if (result) setDraft(guessFromLabel(result.label));
  }

  async function confirmAdd() {
    setBusy(true);
    setError(null);
    try {
      const college = await api("/colleges", {
        method: "POST",
        body: { name: draft.name.trim(), city: draft.city.trim(), lat: place.lat, lng: place.lng },
      });
      setAdding(false);
      setPlace(null);
      choose(college);
      if (college.existing) setNote(`${college.name} was already on the list. We picked it for you.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const heading = <span className="font-accent text-sm tracking-[0.06em] uppercase">{label}</span>;

  // 1. Something is chosen.
  if (value && !adding) {
    return (
      <div className="flex flex-col gap-[7px]">
        {heading}
        <div className="border-[3px] border-ink bg-paper px-[13px] py-3 flex items-center justify-between gap-3 flex-wrap">
          <span className="font-bold text-base">
            {value.name}
            {value.city && <span className="font-normal">, {value.city}</span>}
          </span>
          <span className="flex items-center gap-2">
            {value.status === "pending" && <Chip color="yellow">pending approval</Chip>}
            <button
              type="button"
              className="underline font-mono text-xs uppercase cursor-pointer"
              onClick={() => {
                onChange(null);
                setNote(null);
                setTimeout(() => inputRef.current?.focus(), 0);
              }}
            >
              change
            </button>
          </span>
        </div>
        <Notice kind="info">{note}</Notice>
      </div>
    );
  }

  // 2. "My college isn't listed": find it on the map search, then confirm.
  if (adding) {
    return (
      <div className="flex flex-col gap-3">
        <AddressAutocomplete
          label={`${label}: search the map`}
          placeholder="College name or area, e.g. Ganpat University"
          onSelect={onPlace}
        />
        {place && (
          <div className="border-[3px] border-ink bg-yellow p-3 flex flex-col gap-3" style={{ boxShadow: "4px 4px 0 #000000" }}>
            <p className="font-bold text-base">
              Add {draft.name || "this college"}
              {draft.city ? `, ${draft.city}` : ""}?
            </p>
            <div className="flex gap-2 flex-wrap">
              <input
                aria-label="College name"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className="border-[3px] border-ink bg-paper px-3 py-2 font-bold text-base outline-none flex-1 min-w-[180px]"
              />
              <input
                aria-label="City"
                placeholder="City"
                value={draft.city}
                onChange={(e) => setDraft({ ...draft, city: e.target.value })}
                className="border-[3px] border-ink bg-paper px-3 py-2 font-bold text-base outline-none w-[140px]"
              />
            </div>
            <p className="font-mono text-[11px] uppercase">It shows as &quot;pending approval&quot; until an admin checks it.</p>
            <div className="flex gap-3">
              <SmallButton color="pink" onClick={confirmAdd} disabled={busy || draft.name.trim().length < 3}>
                {busy ? "Adding…" : "Yes, add it"}
              </SmallButton>
              <SmallButton color="paper" onClick={() => setPlace(null)}>
                No
              </SmallButton>
            </div>
          </div>
        )}
        <Notice>{error}</Notice>
        <button
          type="button"
          className="underline font-mono text-xs uppercase cursor-pointer self-start"
          onClick={() => {
            setAdding(false);
            setPlace(null);
            setError(null);
          }}
        >
          back to the list
        </button>
      </div>
    );
  }

  // 3. Search box with a dropdown.
  return (
    <div className="relative flex flex-col gap-[7px]">
      <label htmlFor={`${listId}-input`}>{heading}</label>
      <input
        id={`${listId}-input`}
        ref={inputRef}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open ? `${listId}-${Math.min(active, LAST)}` : undefined}
        autoComplete="off"
        placeholder="Type your college or city"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={onKeyDown}
        className="border-[3px] border-ink bg-paper px-[13px] py-3 font-bold text-base outline-none"
      />
      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute top-full mt-1.5 z-10 w-full max-h-64 overflow-y-auto bg-paper border-[3px] border-ink font-bold text-sm"
          style={{ boxShadow: "5px 5px 0 #000000" }}
        >
          {searching && (
            <li className="px-3.5 py-2.5 font-mono font-normal text-xs uppercase tracking-[0.05em]">searching…</li>
          )}
          {found.error && !searching && <li className="px-3.5 py-2.5 font-mono font-normal text-xs uppercase text-pink">{found.error}</li>}
          {!searching && items.length === 0 && !found.error && (
            <li className="px-3.5 py-2.5 font-mono font-normal text-xs uppercase tracking-[0.05em]">no match yet</li>
          )}
          {items.map((c, i) => (
            <Option key={c.id} id={`${listId}-${i}`} active={active === i} onPick={() => pick(i)} onHover={() => setActive(i)}>
              {c.name}
              {c.city && <span className="font-normal">, {c.city}</span>}
              {c.status === "pending" && (
                <span className="ml-2">
                  <Chip color="yellow">pending approval</Chip>
                </span>
              )}
            </Option>
          ))}
          <Option id={`${listId}-${LAST}`} active={active === LAST} onPick={startAdding} onHover={() => setActive(LAST)} last>
            My college isn&apos;t listed
          </Option>
        </ul>
      )}
    </div>
  );
}

function Option({ id, active, onPick, onHover, last, children }) {
  return (
    <li
      id={id}
      role="option"
      aria-selected={active}
      // mousedown fires before the input's blur closes the list (and works for touch taps)
      onMouseDown={(e) => {
        e.preventDefault();
        onPick();
      }}
      onMouseEnter={onHover}
      className={`px-3.5 py-3 cursor-pointer border-b-[3px] border-ink last:border-b-0 ${active ? "bg-yellow" : ""} ${last ? "bg-paper font-accent uppercase" : ""}`}
    >
      {children}
    </li>
  );
}
