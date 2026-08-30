import Link from "next/link";

export const metadata = {
  title: "HumSafar — Share the ride, split the fare",
  description:
    "HumSafar matches nearby students heading the same way at the same time, so you can share a ride and split the fare.",
};

export default function LandingPage() {
  return (
    <main className="flex-1 bg-[#0a0a0a] text-[#f2f2ed] font-sans relative overflow-hidden">
      <div className="relative max-w-6xl mx-auto px-6 py-16 md:py-24">
        <div className="grid grid-cols-6 gap-4 md:gap-5 auto-rows-[minmax(90px,auto)]">
          {/* Hero card */}
          <div className="relative col-span-6 md:col-span-4 row-span-3 rounded-3xl border border-[#f2f2ed]/10 bg-[#0a0a0a] p-8 md:p-12 flex flex-col justify-center gap-6 overflow-hidden">
            <Blob />

            <div className="relative">
              <span className="inline-block rounded-md bg-[#ff5c7a] text-[#0a0a0a] text-xs font-bold px-3 py-1 -rotate-3 shadow-[3px_3px_0_rgba(0,0,0,0.4)]">
                built by a GTU student
              </span>
            </div>

            <h1
              className="relative text-6xl sm:text-7xl md:text-8xl font-semibold leading-[0.9] lowercase"
              style={{ fontFamily: "var(--font-display)" }}
            >
              hum<span className="text-[#f2f2ed]">safar</span>
            </h1>

            <p className="relative max-w-lg text-lg md:text-xl text-[#f2f2ed]/85">
              You're not the only one making this exact trip right now.
              HumSafar finds the person already headed your way and splits
              the fare between you. Stop paying full price to travel alone.
            </p>

            <Link
              href="/find-ride"
              className="relative w-fit inline-flex items-center justify-center rounded-full bg-[#b4ff39] text-[#0a0a0a] px-8 py-4 font-bold text-lg hover:scale-[1.03] active:scale-[0.98] transition-transform"
            >
              Launch App →
            </Link>
          </div>

          {/* Stat: active requests */}
          <StatCard
            label="active requests"
            value={null}
            className="col-span-3 md:col-span-2 row-span-1"
          />

          {/* Stat: matched groups (taller) */}
          <StatCard
            label="matched groups"
            value={null}
            className="col-span-3 md:col-span-2 row-span-2"
            accent="coral"
          />

          {/* Stat: estimated saved (full width strip) */}
          <StatCard
            label="estimated ₹ saved"
            value={null}
            className="col-span-6 row-span-1"
          />
        </div>

        <p className="text-center text-xs text-[#f2f2ed]/40 mt-8">
          live stats connect once Firestore is configured — see PLANNING.md
        </p>
      </div>
    </main>
  );
}

function StatCard({ label, value, className = "", accent = "lime" }) {
  const accentColor = accent === "coral" ? "#ff5c7a" : "#b4ff39";
  return (
    <div
      className={`rounded-3xl border border-[#f2f2ed]/10 bg-[#f2f2ed]/[0.03] p-6 flex flex-col gap-4 ${className}`}
    >
      <span className="text-sm lowercase text-[#f2f2ed]/60">{label}</span>
      {value == null ? (
        <span
          className="h-8 w-16 rounded-md animate-stat-pulse"
          style={{ backgroundColor: accentColor, opacity: 0.35 }}
          aria-label="connecting"
        />
      ) : (
        <span
          className="text-3xl md:text-4xl font-bold"
          style={{ fontFamily: "var(--font-space-mono)", color: accentColor }}
        >
          {value}
        </span>
      )}
    </div>
  );
}

function Blob() {
  return (
    <svg
      viewBox="0 0 200 200"
      className="pointer-events-none absolute -right-20 -top-24 w-64 h-64 md:w-80 md:h-80 opacity-80 animate-blob-float"
      aria-hidden="true"
    >
      <path
        fill="#b4ff39"
        d="M45.3,-58.4C58.4,-49.5,68.4,-34.5,72.6,-17.7C76.9,-0.9,75.4,17.7,67.6,32.9C59.8,48.1,45.6,59.9,29.6,66.4C13.6,72.9,-4.2,74.1,-21.1,70.1C-38,66.1,-54,56.9,-64.6,42.9C-75.2,28.9,-80.4,10.1,-78.5,-7.8C-76.6,-25.7,-67.6,-42.7,-54.1,-51.8C-40.6,-60.9,-22.6,-62.1,-4.9,-59.7C12.8,-57.3,25.6,-51.3,45.3,-58.4Z"
        transform="translate(100 100)"
      />
    </svg>
  );
}
