import { useId } from "react";

export default function BrutalInput({ label, className = "", inputClassName = "", ...props }) {
  const autoId = useId();
  const id = props.id || autoId;
  return (
    <div className={`flex flex-col gap-[7px] ${className}`}>
      {label && (
        <label htmlFor={id} className="font-accent text-sm tracking-[0.06em] uppercase">{label}</label>
      )}
      <input
        {...props}
        id={id}
        className={`border-[3px] border-ink bg-paper px-[13px] py-3 font-bold text-base outline-none ${inputClassName}`}
      />
    </div>
  );
}
