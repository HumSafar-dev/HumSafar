const FILL = { ink: "bg-ink text-paper", yellow: "bg-yellow", pink: "bg-pink", blue: "bg-blue text-paper", paper: "bg-paper" };

export default function Chip({ color = "paper", children }) {
  return (
    <span className={`${FILL[color]} border-2 border-ink font-mono font-bold text-[11px] uppercase px-2 py-1 whitespace-nowrap`}>
      {children}
    </span>
  );
}
