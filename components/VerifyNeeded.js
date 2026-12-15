import Link from "next/link";
import { VERIFY_LINK, verifyMessage } from "@/lib/verification";

// Shown where an unverified person can't act yet. Renders nothing once verified.
export default function VerifyNeeded({ profile, className = "" }) {
  if (profile.verificationStatus === "verified") return null;
  const needsUpload = profile.verificationStatus !== "pending";
  return (
    <div className={`bg-yellow border-[3px] border-ink p-3 flex flex-wrap items-center gap-x-4 gap-y-2 ${className}`} role="status">
      <p className="font-bold text-sm flex-1 min-w-[200px]">{verifyMessage(profile)}</p>
      <Link href={VERIFY_LINK} className="font-accent uppercase text-sm underline whitespace-nowrap">
        {needsUpload ? "upload ID photo →" : "see status →"}
      </Link>
    </div>
  );
}
