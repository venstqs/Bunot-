/** A still of Reveal Night on the TV: one player's guess, their real Santa, and the letter. */
export function TvPreview() {
  return (
    <figure aria-hidden="true" className="mx-auto w-full max-w-[860px] select-none">
      <div className="rounded-[26px] bg-[#06140c] p-2.5 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.9)] sm:p-3.5">
        <div className="grid aspect-video grid-cols-[1fr_1.05fr] items-center gap-[4%] overflow-hidden rounded-[18px] bg-ground px-[6%]">
          <div>
            <p className="text-[clamp(0.55rem,1.6vw,0.95rem)] text-muted">7 of 12</p>
            <p className="mt-[0.6em] text-[clamp(0.6rem,1.8vw,1.05rem)] text-muted">Aunt Luz guessed</p>
            <p className="font-condensed text-[clamp(1.3rem,4.6vw,2.9rem)] leading-none font-extrabold text-muted line-through decoration-berry decoration-2">
              Grandpa Ben
            </p>
            <p className="mt-[0.9em] text-[clamp(0.6rem,1.8vw,1.05rem)] text-muted">Her Santa was</p>
            <p className="font-condensed text-[clamp(1.8rem,7vw,4.4rem)] leading-[0.9] font-extrabold text-gold">
              Mark
            </p>
          </div>
          <div className="rotate-[1.5deg] rounded-slip bg-paper p-[7%] text-ink shadow-[0_18px_30px_-12px_rgba(0,0,0,0.7)]">
            <p className="text-[clamp(0.5rem,1.5vw,0.85rem)] text-ink-berry">A letter for Aunt Luz</p>
            <p className="mt-[0.6em] text-[clamp(0.6rem,1.9vw,1.15rem)] leading-snug">
              You&apos;re always the first one at every family party and the last to leave. Thank you for
              looking after all of us.
            </p>
            <p className="mt-[0.6em] text-[clamp(0.55rem,1.6vw,0.95rem)] font-semibold">Mark</p>
          </div>
        </div>
      </div>
      <div className="mx-auto h-3 w-1/4 rounded-b-xl bg-[#06140c]" />
    </figure>
  );
}
