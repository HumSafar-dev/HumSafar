import Link from "next/link";
import PageShell from "@/components/PageShell";
import FitHeading from "@/components/ui/FitHeading";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <PageShell center="404">
      <div className="py-10">
        <FitHeading max={96}>wrong turn</FitHeading>
        <p className="font-bold mt-3 max-w-[520px]">We couldn&apos;t find that page. The link may be old, or the ride may have been cancelled.</p>
        <div className="flex flex-wrap gap-5 mt-6 font-accent uppercase text-sm">
          <Link href="/" className="underline">back home</Link>
          <Link href="/find-ride" className="underline">find a ride</Link>
          <Link href="/my-rides" className="underline">my rides</Link>
        </div>
      </div>
    </PageShell>
  );
}
