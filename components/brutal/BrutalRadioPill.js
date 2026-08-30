export default function BrutalRadioPill({ label, checked, onChange, name }) {
  return (
    <label
      className="flex items-center gap-[9px] px-[14px] py-[11px] border-[3px] border-ink font-bold text-[15px] whitespace-nowrap cursor-pointer"
      style={{ background: checked ? "#FFD23F" : "#FFFFFF" }}
    >
      <input type="radio" name={name} checked={checked} onChange={onChange} />
      {label}
    </label>
  );
}
