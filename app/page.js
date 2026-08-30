import TopBar from "@/components/brutal/TopBar";
import MarqueeStrip from "@/components/brutal/MarqueeStrip";
import StickerBadge from "@/components/brutal/StickerBadge";
import StickerTag from "@/components/brutal/StickerTag";
import EyebrowBadge from "@/components/brutal/EyebrowBadge";
import BrutalButton from "@/components/brutal/BrutalButton";
import StatCard from "@/components/brutal/StatCard";
import ChatMockup from "@/components/brutal/ChatMockup";
import AvatarChip from "@/components/brutal/AvatarChip";

export const metadata = {
  title: "HumSafar — Share the ride, split the fare",
  description:
    "HumSafar matches nearby students heading the same way at the same time, so you can share a ride and split the fare.",
};

// TODO: wire to a real Firestore aggregation once a config is supplied (see
// lib/firestoreRequests.js). Values stay null (skeleton "connecting" state)
// until then.
const STATS = { activeRequests: null, matchedGroups: null, savedRupees: null };

export default function LandingPage() {
  return (
    <main
      data-brutal
      className="flex-1 relative overflow-hidden bg-paper text-ink font-sans"
      style={{ paddingBottom: "90px" }}
    >
      <TopBar left="humsafar // beta 0.1" center="ahmedabad" right="split the fare" />

      <div className="relative max-w-[1200px] mx-auto px-6">
        <section
          className="relative grid items-center gap-12"
          style={{
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
            padding: "64px 0 0",
          }}
        >
          {/* Left: headline column */}
          <div className="relative z-[3]" style={{ minWidth: 0 }}>
            <EyebrowBadge>ride-matching for college kids</EyebrowBadge>

            <h1
              className="font-display font-bold lowercase text-ink"
              style={{
                margin: "22px 0 0",
                fontSize: "clamp(48px, 7.6vw, 128px)",
                lineHeight: 0.9,
                letterSpacing: "-0.03em",
                overflowWrap: "break-word",
                paddingRight: "0.08em",
              }}
            >
              humsafar
            </h1>

            <p
              className="font-bold text-ink"
              style={{
                margin: "22px 0 0",
                maxWidth: "460px",
                fontSize: "clamp(19px, 1.6vw, 24px)",
                lineHeight: 1.35,
                textWrap: "pretty",
              }}
            >
              stop main-character-ing your commute alone. share it.
            </p>

            <div className="flex flex-wrap items-center gap-5" style={{ marginTop: "34px" }}>
              <BrutalButton href="/find-ride" arrow>
                Launch App
              </BrutalButton>
              <StickerTag color="yellow" rotate={4}>
                no surge, ever
              </StickerTag>
            </div>
          </div>

          {/* Right: chat collage */}
          <div
            className="relative flex justify-center"
            style={{ padding: "56px 0 64px" }}
          >
            <ChatMockup
              groupInitials="LJ"
              title="LJ 9AM WALE"
              subtitle="24 online"
              messages={[
                { side: "in", text: "bhai tu bhi LJ jaa raha kal 9 baje?", time: "8:41 pm" },
                { side: "out", text: "haa yaar chal split kar lete hai", time: "8:41 pm ✓✓" },
              ]}
            />

            <div className="absolute flex items-center z-[4]" style={{ top: "6px", left: 0 }}>
              <AvatarChip color="blue" rotate={-14} first>
                R
              </AvatarChip>
              <AvatarChip color="yellow" rotate={11}>
                D
              </AvatarChip>
              <AvatarChip color="pink" rotate={-8} small>
                +7
              </AvatarChip>
            </div>

            <div className="absolute z-[5]" style={{ top: 0, right: 0 }}>
              <StickerBadge color="yellow" rotate={13} size={15}>
                built by a GTU student
              </StickerBadge>
            </div>
            <div className="absolute z-[5]" style={{ bottom: "-6px", left: "-12%" }}>
              <StickerBadge color="pink" rotate={-15} size={17}>
                aadha fare, poora vibe
              </StickerBadge>
            </div>
            <div className="absolute z-[5]" style={{ bottom: "74px", right: "-3%" }}>
              <StickerBadge color="blue" rotate={10} size={14}>
                2 min me match
              </StickerBadge>
            </div>
          </div>
        </section>

        <div style={{ marginTop: "56px" }}>
          <MarqueeStrip text="same route • same time • half the fare • same route • same time • half the fare" />
        </div>

        <section
          className="grid"
          style={{
            gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
            gap: "34px",
            marginTop: "38px",
            padding: "8px 8px 20px",
          }}
        >
          <StatCard
            label="active requests"
            value={STATS.activeRequests}
            color="blue"
            rotate={-4}
            barColor="yellow"
            index={0}
          />
          <StatCard
            label="matched groups"
            value={STATS.matchedGroups}
            color="yellow"
            rotate={3}
            barColor="blue"
            index={1}
          />
          <StatCard
            label="estimated ₹ saved"
            value={STATS.savedRupees}
            color="pink"
            rotate={-6}
            barColor="black"
            index={2}
          />
        </section>

        <p
          className="font-mono text-xs tracking-[0.08em] uppercase text-ink"
          style={{ margin: "34px 0 0" }}
        >
          counts start moving with the first request
        </p>
      </div>
    </main>
  );
}
