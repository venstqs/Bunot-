import { readStored } from "./useStored";

/** Every sound is made on the spot, so there are no audio files to download. */
export const SOUND_KEY = "bunot:sound";

let context: AudioContext | null = null;

/** Browsers only allow sound after a tap, so the first call must come from one. */
function audio(): AudioContext | null {
  if (typeof window === "undefined" || typeof AudioContext === "undefined") return null;
  if (readStored(SOUND_KEY) === "off") return null;
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume().catch(() => {});
    return context;
  } catch {
    return null; // A phone without sound still gets the whole show.
  }
}

function noise(ctx: AudioContext, at: number, seconds: number, volume: number, pitch: number) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = pitch;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(at);
}

function bell(ctx: AudioContext, at: number, pitch: number, volume = 0.12) {
  // The second, higher partial is what makes it a bell and not a beep.
  for (const [ratio, level] of [[1, 1], [2.76, 0.35]] as const) {
    const osc = ctx.createOscillator();
    osc.frequency.value = pitch * ratio;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume * level, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 1.1);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + 1.2);
  }
}

/** Paper slips tumbling in a bowl. */
export function playRustle(ms: number) {
  const ctx = audio();
  if (!ctx) return;
  for (let t = 0; t < ms / 1000; t += 0.09) {
    noise(ctx, ctx.currentTime + t, 0.07, 0.12 + Math.random() * 0.12, 2_200 + Math.random() * 2_600);
  }
}

/** One name flicking past while the phone picks who's next. */
export function playTick() {
  const ctx = audio();
  if (ctx) noise(ctx, ctx.currentTime, 0.03, 0.4, 1_600);
}

/** The slip comes out. */
export function playPick() {
  const ctx = audio();
  if (ctx) bell(ctx, ctx.currentTime, 784, 0.08);
}

/** The name is out. */
export function playChime() {
  const ctx = audio();
  if (!ctx) return;
  [1047, 1319, 1568, 2093].forEach((pitch, i) => bell(ctx, ctx.currentTime + i * 0.11, pitch));
}

/** Builds up, for the moment before the real Santa's name. */
export function playDrumroll(ms: number) {
  const ctx = audio();
  if (!ctx) return;
  const seconds = ms / 1000;
  for (let t = 0; t < seconds; t += 0.045) {
    noise(ctx, ctx.currentTime + t, 0.06, 0.12 + 0.4 * (t / seconds), 190);
  }
}
