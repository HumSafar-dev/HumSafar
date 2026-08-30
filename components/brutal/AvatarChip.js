const FILL = { blue: "#3D5AFE", yellow: "#FFD23F", pink: "#FF3EA5" };
const TEXT = { blue: "#FFFFFF", yellow: "#000000", pink: "#000000" };

// 50x50 square chip (not a circle). Pass negative marginLeft when stacking.
export default function AvatarChip({ color, rotate = 0, first = false, small = false, children }) {
  return (
    <span
      className="w-[50px] h-[50px] border-4 border-ink flex items-center justify-center font-accent shrink-0"
      style={{
        background: FILL[color],
        color: TEXT[color],
        boxShadow: "5px 5px 0 #000000",
        fontSize: small ? "15px" : "18px",
        transform: `rotate(${rotate}deg)`,
        marginLeft: first ? 0 : "-10px",
      }}
    >
      {children}
    </span>
  );
}
