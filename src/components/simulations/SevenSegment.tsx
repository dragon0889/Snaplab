/** The kit's 4-digit display module, drawn as red digits on a dark panel. Blank until the program shows a number. */
export function SevenSegment({ value }: { value: number | null }) {
  const digits = value === null ? "    " : String(value).padStart(4, "0").slice(-4);
  return (
    <div className="flex gap-2 rounded-2xl bg-ink px-4 py-3 font-mono text-4xl font-extrabold tabular-nums text-coral" role="img" aria-label={value === null ? "Màn 4 số đang trống" : `Màn 4 số hiện ${value}`}>
      {[...digits].map((d, i) => (
        <span key={i} className="grid h-12 w-8 place-items-center">
          {d.trim() || <span className="text-white/20">–</span>}
        </span>
      ))}
    </div>
  );
}
