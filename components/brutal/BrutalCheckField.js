export default function BrutalCheckField({ label, checked, onChange, className = "" }) {
  return (
    <label
      className={`flex items-center gap-2.5 self-end px-[13px] py-3 border-[3px] border-ink bg-paper font-bold text-sm cursor-pointer ${className}`}
    >
      <input type="checkbox" checked={checked} onChange={onChange} />
      {label}
    </label>
  );
}
