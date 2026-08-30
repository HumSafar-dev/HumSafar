"use client";

import { useEffect, useRef, useState } from "react";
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
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (!query || query.trim().length < 3) {
      setSuggestions([]);
      return;
    }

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
    <div className="relative flex flex-col gap-1">
      <label className="text-sm font-medium">{label}</label>
      <input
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
        className="rounded-md border border-black/15 dark:border-white/20 px-3 py-2 bg-transparent"
      />
      {open && (loading || suggestions.length > 0) && (
        <ul className="absolute top-full mt-1 z-10 w-full max-h-56 overflow-y-auto rounded-md border border-black/15 dark:border-white/20 bg-[var(--background)] shadow-lg">
          {loading && (
            <li className="px-3 py-2 text-sm text-[var(--foreground)]/50">
              Searching…
            </li>
          )}
          {!loading &&
            suggestions.map((s, i) => (
              <li
                key={`${s.lat}-${s.lng}-${i}`}
                onMouseDown={() => handlePick(s)}
                className="px-3 py-2 text-sm cursor-pointer hover:bg-black/5 dark:hover:bg-white/10"
              >
                {s.label}
              </li>
            ))}
        </ul>
      )}
    </div>
  );
}
