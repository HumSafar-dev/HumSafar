const FILL = { yellow: "#FFD23F", blue: "#3D5AFE", pink: "#FF3EA5" };
const TEXT = { yellow: "#000000", blue: "#FFFFFF", pink: "#000000" };
const CHIP_BG = { yellow: "#000000", blue: "#FFFFFF", pink: "#000000" };
const CHIP_TEXT = { yellow: "#FFFFFF", blue: "#000000", pink: "#FFFFFF" };

export default function ResultCard({ color, rotate, title, modeChip, riders, footer }) {
  return (
    <div
      className="border-4 border-ink p-[18px]"
      style={{
        background: FILL[color],
        color: TEXT[color],
        boxShadow: "10px 10px 0 #000000",
        transform: `rotate(${rotate}deg)`,
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <span className="font-accent text-xl leading-[1.15] tracking-[0.02em] uppercase">
          {title}
        </span>
        {modeChip && (
          <span
            className="font-mono font-bold text-[11px] uppercase whitespace-nowrap px-[9px] py-[5px]"
            style={{ background: CHIP_BG[color], color: CHIP_TEXT[color] }}
          >
            {modeChip}
          </span>
        )}
      </div>
      {riders?.length > 0 && (
        <ul className="mt-3.5 pl-5 font-bold text-[15px] leading-[1.6] list-disc">
          {riders.map((r, i) => (
            <li key={i}>{r}</li>
          ))}
        </ul>
      )}
      {footer && (
        <p className="mt-3.5 font-mono text-[11px] uppercase tracking-[0.05em]">{footer}</p>
      )}
    </div>
  );
}
