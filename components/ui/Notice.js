// Small error / info line in the mono style used across the app.
export default function Notice({ kind = "error", children }) {
  if (!children) return null;
  return (
    <p className={`font-mono text-xs uppercase tracking-[0.05em] ${kind === "error" ? "text-pink" : ""}`}>
      {children}
    </p>
  );
}
