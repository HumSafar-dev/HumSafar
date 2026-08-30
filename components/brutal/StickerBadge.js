const FILL = { yellow: "#FFD23F", pink: "#FF3EA5", blue: "#3D5AFE" };
const TEXT = { yellow: "#000000", pink: "#000000", blue: "#FFFFFF" };

// Large collage sticker -- rotated, hard-shadowed, meant to look slapped on.
export default function StickerBadge({
  color = "yellow",
  rotate = 0,
  size = 15,
  className = "",
  style,
  children,
}) {
  const padding = size <= 14 ? "9px 13px" : "10px 14px";
  return (
    <div
      className={`border-4 border-ink font-accent uppercase whitespace-nowrap ${className}`}
      style={{
        background: FILL[color],
        color: TEXT[color],
        boxShadow: "7px 7px 0 #000000",
        padding,
        fontSize: `${size}px`,
        letterSpacing: "0.035em",
        transform: `rotate(${rotate}deg)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
}
