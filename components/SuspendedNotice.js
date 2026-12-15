import { suspendedMessage, suspendedUntilOf } from "@/lib/suspension";

// Shown while someone is suspended. Renders nothing otherwise (and once the date passes).
export default function SuspendedNotice({ profile, className = "" }) {
  if (!suspendedUntilOf(profile)) return null;
  return (
    <div className={`bg-pink border-[3px] border-ink p-3 ${className}`} role="status">
      <p className="font-accent uppercase text-sm tracking-[0.04em]">account suspended</p>
      <p className="font-bold text-sm mt-1">{suspendedMessage(profile)}</p>
    </div>
  );
}
