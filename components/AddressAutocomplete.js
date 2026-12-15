"use client";

import { useEffect, useId, useRef, useState } from "react";
import { geocodeAddress } from "@/lib/geo";

const DEBOUNCE_MS = 400;

/**
 * Text input with Nominatim-backed address suggestions.
 * Calls onSelect({ label, lat, lng }) when the user picks a suggestion.
 */
export default function AddressAutocomplete({
  label,
  placeholder,
  value,
  onSelect,
  required = false,
}) {
  const [query, setQuery] = useState(value?.label || "");
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const shown = query.trim().length >= 3 ? suggestions : [];
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef(null);
  const inputId = useId();

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (!query || query.trim().length < 3) return;

    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const results = await geocodeAddress(query);
        setSuggestions(results);
      } catch {
        setSuggestions([]);
      } finally {
        setLoading(false);
      }
    }, DEBOUNCE_MS);

    return () => clearTimeout(debounceRef.current);
  }, [query]);

  function handlePick(result) {
    setQuery(result.label);
    setSuggestions([]);
    setOpen(false);
    onSelect(result);
  }

  return (
    <div className="relative flex flex-col gap-[7px]">
      <label htmlFor={inputId} className="font-accent text-sm tracking-[0.06em] uppercase">{label}</label>
      <input
        id={inputId}
        type="text"
        required={required}
        value={query}
        placeholder={placeholder}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          onSelect(null); // invalidate previously-selected coordinates
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        className="border-[3px] border-ink bg-paper px-[13px] py-3 font-bold text-base outline-none"
      />
      {open && (loading || shown.length > 0) && (
        <ul
          className="absolute top-full mt-1.5 z-10 w-full max-h-56 overflow-y-auto bg-paper border-[3px] border-ink font-bold text-sm"
          style={{ boxShadow: "5px 5px 0 #000000" }}
        >
          {loading && (
            <li className="px-3.5 py-2.5 font-mono font-normal text-xs uppercase tracking-[0.05em]">
              searching…
            </li>
          )}
          {!loading &&
            shown.map((s, i) => (
              <li
                key={`${s.lat}-${s.lng}-${i}`}
                onMouseDown={() => handlePick(s)}
                className="px-3.5 py-2.5 cursor-pointer hover:bg-yellow border-b-[3px] border-ink last:border-b-0"
              >
                {s.label}
              </li>
            ))}
        </ul>
      )}
    </div>
  );
}
