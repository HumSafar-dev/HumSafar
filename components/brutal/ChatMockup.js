export default function ChatMockup({
  groupInitials,
  title,
  subtitle,
  messages,
}) {
  return (
    <div
      className="relative z-[2] bg-paper border-4 border-ink"
      style={{
        width: "min(330px, 84vw)",
        boxShadow: "12px 12px 0 #000000",
        transform: "rotate(-11deg)",
      }}
    >
      <div className="flex items-center gap-2.5 px-3.5 py-3 bg-blue border-b-4 border-ink text-paper">
        <span className="w-8 h-8 bg-yellow border-[3px] border-ink flex items-center justify-center font-accent text-sm text-ink shrink-0">
          {groupInitials}
        </span>
        <span className="flex flex-col min-w-0">
          <span className="font-accent text-[15px] leading-[1.2] uppercase whitespace-nowrap">
            {title}
          </span>
          <span className="font-mono text-[11px] leading-[1.3] whitespace-nowrap">
            {subtitle}
          </span>
        </span>
      </div>

      <div
        className="flex flex-col gap-3.5 bg-paper"
        style={{ padding: "18px 14px 22px" }}
      >
        {messages.map((m, i) => (
          <div
            key={i}
            className={`border-[3px] border-ink px-3.5 py-2.5 font-bold text-[15px] leading-[1.3] ${
              m.side === "in" ? "self-start bg-yellow" : "self-end bg-pink"
            }`}
            style={{ maxWidth: "84%", boxShadow: "5px 5px 0 #000000" }}
          >
            {m.text}
            <span className="block mt-1.5 font-mono font-normal text-[10px]">
              {m.time}
            </span>
          </div>
        ))}
        <div className="self-start flex items-center gap-1.5 px-3.5 py-2.5 bg-paper border-[3px] border-ink">
          {[0, 0.33, 0.66].map((delay) => (
            <span
              key={delay}
              className="w-[7px] h-[7px] bg-ink animate-hs-flash"
              style={{ animationDelay: `${delay}s`, animationDuration: "1s" }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
