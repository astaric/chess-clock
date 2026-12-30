// Sounds made with WebAudio: no audio files.
let ctx: AudioContext | null = null;

/** Call from a user tap (iOS rule). */
export function unlockAudio(): void {
  try {
    ctx ??= new AudioContext();
    if (ctx.state !== 'running') void ctx.resume();
  } catch {
    /* audio is optional */
  }
}

function tone(type: OscillatorType, pitch: number, end: number, volume: number, delay: number, length: number): void {
  if (!ctx || ctx.state !== 'running') return;
  const at = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(pitch, at);
  osc.frequency.exponentialRampToValueAtTime(end, at + length);
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + length);
}

/** The lever of a clock: each side has its own pitch. */
export const press = (side: number) => tone('triangle', side ? 420 : 560, side ? 210 : 280, 0.5, 0, 0.07);

export function alarm(): void {
  for (let i = 0; i < 3; i++) tone('square', 880, 860, 0.25, i * 0.3, 0.22);
}
