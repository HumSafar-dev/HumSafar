// A big headline that always stays on ONE line: it is sized from the width of
// the box it sits in (container query units), up to a maximum, so it scales
// down instead of wrapping, at any zoom level or screen width.
//
// 0.62 is a little more than the widest letters of the display font measured
// (about 0.60 em per character), so the text always fits.
const EM_PER_CHAR = 0.62;

export default function FitHeading({ as: Tag = "h1", max = 46, children, style, className = "" }) {
  const text = String(children);
  return (
    <div style={{ containerType: "inline-size", minWidth: 0 }}>
      <Tag
        className={`font-display font-bold lowercase ${className}`}
        style={{
          margin: 0,
          fontSize: `max(12px, min(${max}px, calc(100cqw / ${(text.length * EM_PER_CHAR).toFixed(2)})))`,
          lineHeight: 0.9,
          letterSpacing: "-0.03em",
          whiteSpace: "nowrap",
          ...style,
        }}
      >
        {children}
      </Tag>
    </div>
  );
}
