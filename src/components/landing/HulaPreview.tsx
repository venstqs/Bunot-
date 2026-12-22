/** A still of the Guessing Week screen: today's hint from your Santa, and today's guess. */
export function HulaPreview() {
  const days = [1, 2, 3, 4, 5];
  const today = 3;
  const chips = ["Aunt Baby", "Grandpa Ben", "Joy", "Paolo"];

  return (
    <div aria-hidden="true" className="mx-auto w-full max-w-[340px] select-none">
      <div className="flex items-center justify-between">
        <p className="font-display text-lg font-bold">Day {today} of 5</p>
        <div className="flex gap-1.5">
          {days.map((d) => (
            <span
              key={d}
              className={`h-2 w-6 rounded-full ${d < today ? "bg-gold" : d === today ? "bg-gold/60" : "bg-card"}`}
            />
          ))}
        </div>
      </div>

      <div className="mt-4 space-y-2.5">
        <div className="rounded-panel rounded-bl-md bg-card p-4">
          <p className="text-xs text-muted">Day 2, from your Santa</p>
          <p className="mt-1 leading-snug">We sat next to each other at the last reunion.</p>
        </div>
        <div className="rounded-panel rounded-bl-md bg-elevated p-4 ring-1 ring-inset ring-gold/50">
          <p className="text-xs text-gold">Today, from your Santa</p>
          <p className="mt-1 text-lg leading-snug font-semibold">
            If I were a snack, I&apos;d be sweet with a little crunch.
          </p>
        </div>
      </div>

      <p className="mt-6 text-sm font-semibold">Who&apos;s your Santa?</p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {chips.map((name) => (
          <span
            key={name}
            className={`rounded-full px-4 py-2.5 text-sm ${
              name === "Grandpa Ben" ? "bg-berry font-semibold text-on-berry" : "bg-elevated text-warm"
            }`}
          >
            {name}
          </span>
        ))}
      </div>
    </div>
  );
}
