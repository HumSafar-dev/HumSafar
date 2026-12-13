// Compact brutalist button for actions inside cards.
const FILL = { pink: "bg-pink", yellow: "bg-yellow", blue: "bg-blue text-paper", paper: "bg-paper" };

export default function SmallButton({ color = "yellow", type = "button", className = "", children, ...props }) {
  return (
    <button
      type={type}
      {...props}
      className={`${FILL[color]} border-[3px] border-ink font-accent uppercase tracking-[0.04em] text-sm px-4 py-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:translate-x-0.5 hover:translate-y-0.5 ${className}`}
      style={{ boxShadow: "4px 4px 0 #000000" }}
    >
      {children}
    </button>
  );
}
