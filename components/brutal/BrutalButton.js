import Link from "next/link";

export default function BrutalButton({
  href,
  type = "button",
  onClick,
  disabled,
  fullWidth = false,
  size = "cta", // "cta" | "submit"
  arrow = false,
  className = "",
  children,
}) {
  const fontSize = size === "cta" ? "24px" : "22px";
  const padding = fullWidth ? "16px 22px" : "18px 30px";
  const cls = `inline-flex items-center justify-center gap-3 bg-pink text-ink border-4 border-ink font-accent uppercase whitespace-nowrap cursor-pointer disabled:opacity-50 hover:translate-x-1 hover:translate-y-1 hover:shadow-hard-4 active:translate-x-2 active:translate-y-2 active:shadow-none ${
    fullWidth ? "w-full" : "w-fit"
  } ${className}`;
  const style = {
    padding,
    fontSize,
    letterSpacing: size === "cta" ? "0.02em" : "0.03em",
    boxShadow: "8px 8px 0 #000000",
  };
  const content = (
    <>
      {children}
      {arrow && (
        <span style={{ fontSize, lineHeight: 1 }} aria-hidden="true">
          →
        </span>
      )}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={cls} style={style}>
        {content}
      </Link>
    );
  }

  return (
    <button type={type} onClick={onClick} disabled={disabled} className={cls} style={style}>
      {content}
    </button>
  );
}
