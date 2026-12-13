"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import SmallButton from "./ui/SmallButton";
import Notice from "./ui/Notice";

// Star rating for one co-rider after the ride.
export default function RatingBox({ member, groupId, alreadyRated, onRated }) {
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState(null);

  if (alreadyRated) return <p className="font-mono text-[11px] uppercase mt-2.5">you rated {member.name}. thanks!</p>;

  async function submit(e) {
    e.preventDefault();
    setError(null);
    try {
      await api(`/groups/${groupId}/rate`, { method: "POST", body: { userId: member.userId, stars, comment } });
      onRated();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form onSubmit={submit} className="mt-2.5 flex flex-col gap-2">
      <div className="flex gap-1" role="radiogroup" aria-label={`Rate ${member.name}`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-label={`${n} stars`}
            onClick={() => setStars(n)}
            className={`w-9 h-9 border-[3px] border-ink font-bold cursor-pointer ${n <= stars ? "bg-yellow" : "bg-paper"}`}
          >
            ★
          </button>
        ))}
      </div>
      <input
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        maxLength={300}
        placeholder="A short note (optional)"
        className="border-[3px] border-ink px-2 py-1.5 font-bold text-sm"
      />
      <SmallButton type="submit" color="pink" disabled={!stars} className="self-start">
        Rate {member.name}
      </SmallButton>
      <Notice>{error}</Notice>
    </form>
  );
}
