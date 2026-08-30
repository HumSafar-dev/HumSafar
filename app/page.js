import Link from "next/link";

export const metadata = {
  title: "HumSafar — Share the ride, split the fare",
  description:
    "HumSafar matches nearby students heading the same way at the same time, so you can share a ride and split the fare.",
};

export default function LandingPage() {
  return (
    <main className="flex-1 flex flex-col">
      <section className="flex-1 flex flex-col items-center justify-center text-center px-6 py-24 gap-6">
        <span className="text-sm font-medium tracking-wide uppercase text-emerald-600">
          Built for GTU students
        </span>
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight max-w-2xl">
          HumSafar
        </h1>
        <p className="text-lg sm:text-xl max-w-xl text-[var(--foreground)]/80">
          Share the ride, split the fare.
        </p>
        <p className="max-w-2xl text-base text-[var(--foreground)]/70">
          Every day, dozens of students on the same campus travel the same
          route at the same time — alone, in separate autos and cabs, paying
          full fare each. HumSafar matches nearby requests by route, timing,
          and travel mode so you can team up with someone already headed
          your way, and split what you'd have paid solo.
        </p>
        <Link
          href="/find-ride"
          className="mt-4 inline-flex items-center justify-center rounded-full bg-emerald-600 px-8 py-3 text-white font-semibold text-lg hover:bg-emerald-700 transition-colors"
        >
          Launch App
        </Link>
      </section>

      <section className="border-t border-black/10 dark:border-white/10 px-6 py-12">
        <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-8 text-center">
          <ImpactStat label="Active requests" value="—" />
          <ImpactStat label="Matched groups" value="—" />
          <ImpactStat label="Estimated ₹ saved" value="—" />
        </div>
        <p className="text-center text-xs text-[var(--foreground)]/50 mt-6">
          Live stats connect once Firestore is configured — see PLANNING.md.
        </p>
      </section>
    </main>
  );
}

function ImpactStat({ label, value }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-3xl font-bold">{value}</span>
      <span className="text-sm text-[var(--foreground)]/60">{label}</span>
    </div>
  );
}
