"use client";

import Link from "next/link";
import TopBar from "@/components/brutal/TopBar";
import { useAuth } from "@/lib/AuthContext";
import { useApiData } from "@/lib/useApiData";
import FitHeading from "@/components/ui/FitHeading";

const LINKS = [
  { href: "/find-ride", label: "find a ride" },
  { href: "/my-rides", label: "my rides" },
  { href: "/profile", label: "profile" },
];

// Top bar + navigation shared by every signed-in page.
export default function PageShell({ center = "ahmedabad", children }) {
  const { profile } = useAuth();
  // Unread count for the "my rides" link; only asked for once signed in with a profile.
  const { data: notes } = useApiData(profile ? "/notifications" : null, { refreshMs: 30000 });
  const unread = notes?.unread || 0;
  // Admins see how many safety reports nobody has looked at yet.
  const { data: reportCount } = useApiData(profile?.isAdmin ? "/admin/reports/summary" : null, { refreshMs: 30000 });
  const openReports = reportCount?.open || 0;
  const links = profile?.isAdmin ? [...LINKS, { href: "/admin", label: "admin" }] : LINKS;

  return (
    <main data-brutal className="flex-1 bg-paper text-ink font-sans">
      <TopBar left="humsafar" center={center} right="split the fare" />
      <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 px-6 py-3 border-b-4 border-ink font-accent uppercase tracking-[0.06em] text-sm">
        <Link href="/" className="underline">
          home
        </Link>
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="underline">
            {l.label}
            {l.href === "/admin" && openReports > 0 && (
              <span className="ml-1.5 bg-pink border-2 border-ink px-1.5 text-xs no-underline inline-block" title="open safety reports">
                {openReports}
              </span>
            )}
            {l.href === "/my-rides" && unread > 0 && (
              <span className="ml-1.5 bg-pink border-2 border-ink px-1.5 text-xs no-underline inline-block">{unread}</span>
            )}
          </Link>
        ))}
      </nav>
      <div className="px-6 pt-7 pb-12 max-w-[1200px] mx-auto">{children}</div>
      <footer className="px-6 pb-8 max-w-[1200px] mx-auto font-mono text-xs uppercase">
        <Link href="/privacy" className="underline">privacy</Link> · <Link href="/terms" className="underline">terms</Link>
      </footer>
    </main>
  );
}

export function PageTitle({ title, children }) {
  return (
    <div className="mb-6">
      <FitHeading max={46}>{title}</FitHeading>
      {children && <p className="font-bold mt-2.5 max-w-[520px]" style={{ fontSize: "17px", lineHeight: 1.3 }}>{children}</p>}
    </div>
  );
}
