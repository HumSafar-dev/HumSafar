export default function MapFrame({ children }) {
  return (
    <div
      className="bg-paper border-4 border-ink overflow-hidden"
      style={{ boxShadow: "12px 12px 0 #000000" }}
    >
      <div className="flex items-center justify-between gap-3 px-[14px] py-[11px] bg-ink text-paper font-accent text-[15px] tracking-[0.08em] uppercase">
        <span>live map</span>
        <span className="flex items-center gap-3.5 font-mono text-[11px] normal-case">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 bg-pink border-2 border-paper" />
            offering
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 bg-blue border-2 border-paper" />
            joining
          </span>
        </span>
      </div>
      <div className="border-t-4 border-ink" style={{ height: "640px", width: "100%" }}>
        {children}
      </div>
    </div>
  );
}
