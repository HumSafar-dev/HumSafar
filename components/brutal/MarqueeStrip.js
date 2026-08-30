export default function MarqueeStrip({ text, size = 16, tracking = "0.16em" }) {
  return (
    <div
      className="bg-ink text-paper border-4 border-ink px-4 py-2.5 font-accent uppercase whitespace-nowrap overflow-hidden"
      style={{ fontSize: `${size}px`, letterSpacing: tracking }}
    >
      {text}
    </div>
  );
}
