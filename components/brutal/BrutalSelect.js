const FILL = { yellow: "#FFD23F", blue: "#3D5AFE" };
const TEXT = { yellow: "#000000", blue: "#FFFFFF" };

import { useId } from "react";

export default function BrutalSelect({ label, fill = "yellow", className = "", children, ...props }) {
  const autoId = useId();
  const id = props.id || autoId;
  return (
    <div className={`flex flex-col gap-[7px] ${className}`}>
      {label && (
        <label htmlFor={id} className="font-accent text-sm tracking-[0.06em] uppercase">{label}</label>
      )}
      <select
        {...props}
        id={id}
        className="border-[3px] border-ink px-[13px] py-3 font-bold text-base outline-none"
        style={{ background: FILL[fill], color: TEXT[fill], borderRadius: 0 }}
      >
        {children}
      </select>
    </div>
  );
}
