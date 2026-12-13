// The standard bordered box with a hard shadow.
export default function Panel({ color = "paper", className = "", children, ...props }) {
  const fill = { paper: "bg-paper", yellow: "bg-yellow", pink: "bg-pink", blue: "bg-blue text-paper" }[color];
  return (
    <div
      className={`${fill} border-4 border-ink p-5 ${className}`}
      style={{ boxShadow: "8px 8px 0 #000000" }}
      {...props}
    >
      {children}
    </div>
  );
}
