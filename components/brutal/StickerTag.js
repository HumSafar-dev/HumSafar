const FILL = { yellow: "#FFD23F", pink: "#FF3EA5", blue: "#3D5AFE" };
const TEXT = { yellow: "#000000", pink: "#000000", blue: "#FFFFFF" };

// Small inline tag -- "no surge, ever", find-ride filter chips.
export default function StickerTag({
  color = "yellow",
  rotate = 0,
  variant = "mono", // "mono" (landing, Space Mono) | "accent" (find-ride filters, Anton)
  className = "",
  children,
}) {
  return (
    <span
      className={`inline-block border-[3px] border-ink whitespace-nowrap uppercase ${
        variant === "accent" ? "font-accent" : "font-mono font-bold"
      } ${className}`}
      style={{
        background: FILL[color],
        color: TEXT[color],
        boxShadow: "5px 5px 0 #000000",
        padding: "8px 12px",
        fontSize: variant === "accent" ? "13px" : "12px",
        letterSpacing: variant === "accent" ? "0.04em" : undefined,
        transform: `rotate(${rotate}deg)`,
      }}
    >
      {children}
    </span>
  );
}
