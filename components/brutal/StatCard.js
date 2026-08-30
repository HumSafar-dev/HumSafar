const FILL = { blue: "#3D5AFE", yellow: "#FFD23F", pink: "#FF3EA5" };
const TEXT = { blue: "#FFFFFF", yellow: "#000000", pink: "#000000" };
const BAR = { yellow: "#FFD23F", blue: "#3D5AFE", black: "#000000" };

const BAR_DELAYS = ["0s", "0.3s", "0.6s"];
const LABEL_DELAYS = ["0s", "0.2s", "0.4s"];

export default function StatCard({ label, value, color, rotate, barColor, index = 0 }) {
  return (
    <div
      className="border-4 border-ink flex flex-col justify-between gap-5 p-5"
      style={{
        background: FILL[color],
        color: TEXT[color],
        boxShadow: "10px 10px 0 #000000",
        minHeight: "176px",
        transform: `rotate(${rotate}deg)`,
      }}
    >
      <span className="font-accent text-base tracking-[0.05em] uppercase">{label}</span>
      {value != null ? (
        <div className="font-mono font-bold text-[54px] leading-none">{value}</div>
      ) : (
        <SkeletonBar barColor={BAR[barColor]} index={index} />
      )}
    </div>
  );
}

function SkeletonBar({ barColor, index }) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="h-11 bg-paper border-[3px] border-ink p-1">
        <div
          className="h-full animate-hs-load"
          style={{ background: barColor, animationDelay: BAR_DELAYS[index] }}
        />
      </div>
      <span
        className="font-mono text-[11px] tracking-[0.1em] uppercase animate-hs-flash"
        style={{ animationDelay: LABEL_DELAYS[index] }}
      >
        connecting
      </span>
    </div>
  );
}
