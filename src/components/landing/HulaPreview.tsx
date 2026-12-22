/** A still of the Hula Week screen: today's hint from your Santa, and today's guess. */
export function HulaPreview() {
  const days = [1, 2, 3, 4, 5];
  const today = 3;
  const chips = ["Tita Baby", "Lolo Ben", "Ate Joy", "Paolo"];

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
          <p className="mt-1 leading-snug">Magkatabi tayo noong huling reunion.</p>
        </div>
        <div className="rounded-panel rounded-bl-md bg-elevated p-4 ring-1 ring-inset ring-gold/50">
          <p className="text-xs text-gold">Today, from your Santa</p>
          <p className="mt-1 text-lg leading-snug font-semibold">Turon ako: sweet, pero may crunch.</p>
        </div>
      </div>

      <p className="mt-6 text-sm font-semibold">Sino ang Santa mo?</p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {chips.map((name) => (
          <span
            key={name}
            className={`rounded-full px-4 py-2.5 text-sm ${
              name === "Lolo Ben" ? "bg-gold font-semibold text-gold-ink" : "bg-card text-warm"
            }`}
          >
            {name}
          </span>
        ))}
      </div>
    </div>
  );
}
