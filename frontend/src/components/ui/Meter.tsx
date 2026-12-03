// Seats ya capacity dikhane ke liye. Rang sirf madad hai: label hamesha text me bhi likha hota hai.
export function Meter({ value, max, label }: { value: number; max: number; label: string }) {
  const ratio = max > 0 ? Math.min(value / max, 1) : 0;
  const tone = ratio >= 1 ? "bg-margin" : ratio >= 0.9 ? "bg-pencil" : "bg-brand";
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(value, max)}
      className="h-2 w-full overflow-hidden rounded-full bg-rule/70"
    >
      <div className={`h-full rounded-full ${tone}`} style={{ width: `${Math.round(ratio * 100)}%` }} />
    </div>
  );
}
