export default function TopBar({ left, center, right }) {
  return (
    <div className="bg-ink text-paper px-6 py-3 flex items-center justify-between gap-4 font-mono text-xs tracking-[0.14em] uppercase whitespace-nowrap overflow-hidden">
      <span>{left}</span>
      <span>{center}</span>
      <span>{right}</span>
    </div>
  );
}
