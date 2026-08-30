export default function EyebrowBadge({ children }) {
  return (
    <div
      className="inline-block bg-blue text-paper border-[3px] border-ink font-accent text-[15px] tracking-[0.06em] uppercase"
      style={{ boxShadow: "6px 6px 0 #000000", padding: "7px 14px", transform: "rotate(-3deg)" }}
    >
      {children}
    </div>
  );
}
