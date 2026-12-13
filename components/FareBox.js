// Shows the estimated fare and each person's share.
export default function FareBox({ fare }) {
  if (!fare) return null;
  if (fare.total === 0) {
    return <p className="font-mono text-[11px] uppercase mt-3">walking together costs nothing.</p>;
  }
  return (
    <div className="border-[3px] border-ink bg-paper text-ink p-3 mt-4">
      <p className="font-accent uppercase text-lg">
        ₹{fare.perPerson} each <span className="font-mono text-[11px] normal-case">({fare.riders} riders)</span>
      </p>
      <p className="font-mono text-[11px] uppercase tracking-[0.04em] mt-1 leading-[1.5]">
        est. ₹{fare.total} total · {fare.distanceKm} km × ₹{fare.ratePerKm}/km
        {fare.savingsPerPerson > 0 && <> · you save about ₹{fare.savingsPerPerson} vs. riding alone</>}
      </p>
    </div>
  );
}
