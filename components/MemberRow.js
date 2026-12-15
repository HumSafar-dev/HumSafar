import Chip from "./ui/Chip";
import { MODE_LABELS, formatDate } from "@/lib/constants";

// One person in a group: who they are, where they start, when they travel.
// Locations carry an "approx" chip until the group is confirmed.
export default function MemberRow({ member, children }) {
  return (
    <li className="border-[3px] border-ink bg-paper p-3 text-ink">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-bold text-base">
          {member.name}
          {member.isMe && " (you)"}
        </span>
        <Chip color={member.role === "offering" ? "pink" : "blue"}>
          {member.role === "offering" ? "offering" : "joining"}
        </Chip>
        {member.verified && <Chip color="yellow">verified</Chip>}
        {member.ratingAvg != null && (
          <Chip>
            ★ {member.ratingAvg} ({member.ratingCount})
          </Chip>
        )}
        {member.status && <Chip color={member.status === "accepted" ? "yellow" : "paper"}>{member.status}</Chip>}
        {member.payment === "marked" && <Chip>says paid</Chip>}
        {member.payment === "confirmed" && <Chip color="yellow">paid</Chip>}
      </div>
      <p className="font-mono text-[11px] uppercase tracking-[0.04em] mt-2 leading-[1.5]">
        {member.earliest}–{member.latest} · {MODE_LABELS[member.mode]}
        <br />
        from {member.src.label} {!member.exact && <Chip>approx</Chip>}
        <br />
        to {member.dst.label}
      </p>
      {children}
    </li>
  );
}
