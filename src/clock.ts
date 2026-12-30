/** The two halves of the screen: 0 is the top (or left), 1 the bottom (or right). */
export type Side = 0 | 1;
export type Phase = 'ready' | 'running' | 'paused' | 'over';

/** Minutes for the game, and seconds added after each move. */
export interface Control { minutes: number; increment: number }

export interface Snapshot { control: Control; left: [number, number]; moves: [number, number]; turn: Side | null; phase: Phase }

export const other = (side: Side): Side => (side ? 0 : 1);

/**
 * The state of the game, with no timers of its own: every call is given the current time in ms,
 * so a late frame or a page in the background costs no accuracy.
 */
export class Clock {
  phase: Phase = 'ready';
  /** Whose time runs, or ran when paused or over; null before the first tap. */
  turn: Side | null = null;
  moves: [number, number] = [0, 0];
  control: Control;
  private left: [number, number];
  private since = 0;

  constructor(control: Control) {
    this.control = control;
    this.left = [control.minutes * 60_000, control.minutes * 60_000];
  }

  remaining(side: Side, now: number): number {
    const used = this.phase === 'running' && this.turn === side ? Math.max(0, now - this.since) : 0;
    return Math.max(0, this.left[side] - used);
  }

  /** A player taps their own half. Returns whether it counted. */
  tap(side: Side, now: number): boolean {
    if (this.phase === 'ready') {
      // Black starts White's clock; this is not a move.
      this.phase = 'running';
      this.turn = other(side);
      this.since = now;
      return true;
    }
    if (this.phase !== 'running' || this.turn !== side || this.check(now)) return false;
    this.left[side] = this.remaining(side, now) + this.control.increment * 1000;
    this.moves[side]++;
    this.turn = other(side);
    this.since = now;
    return true;
  }

  pause(now: number): void {
    if (this.phase !== 'running' || this.check(now)) return;
    this.left[this.turn!] = this.remaining(this.turn!, now);
    this.phase = 'paused';
  }

  resume(now: number): void {
    if (this.phase !== 'paused') return;
    this.phase = 'running';
    this.since = now;
  }

  /** Ends the game if the running time is up. Returns true only when it ends it. */
  check(now: number): boolean {
    if (this.phase !== 'running' || this.remaining(this.turn!, now) > 0) return false;
    this.left[this.turn!] = 0;
    this.phase = 'over';
    return true;
  }

  /** What to keep in case the page is closed. A running game comes back paused. */
  snapshot(now: number): Snapshot {
    return {
      control: this.control,
      left: [this.remaining(0, now), this.remaining(1, now)],
      moves: [...this.moves],
      turn: this.turn,
      phase: this.phase === 'running' ? 'paused' : this.phase,
    };
  }

  /** Null if the saved value is not a usable game. */
  static restore(saved: unknown): Clock | null {
    const s = saved as Snapshot | null;
    const pair = (p: unknown) => Array.isArray(p) && p.length === 2 && p.every((n) => Number.isFinite(n) && n >= 0);
    if (!s || !isControl(s.control) || !pair(s.left) || !pair(s.moves)) return null;
    if ((s.phase !== 'paused' && s.phase !== 'over') || (s.turn !== 0 && s.turn !== 1)) return null;
    const clock = new Clock({ minutes: s.control.minutes, increment: s.control.increment });
    clock.left = [...s.left];
    clock.moves = [...s.moves];
    clock.turn = s.turn;
    clock.phase = s.phase;
    return clock;
  }
}

export function isControl(value: unknown): value is Control {
  const c = value as Control | null;
  return !!c && Number.isFinite(c.minutes) && c.minutes > 0 && c.minutes <= 180
    && Number.isFinite(c.increment) && c.increment >= 0 && c.increment <= 60;
}

/** Under this much time, tenths of a second are shown. */
export const TENTHS_MS = 20_000;

/** Rounded up, so zero shows only once the time is really up. */
export function format(ms: number): string {
  const two = (n: number) => String(n).padStart(2, '0');
  if (ms <= TENTHS_MS - 100) {
    const tenths = Math.ceil(ms / 100);
    return `0:${two(Math.floor(tenths / 10))}.${tenths % 10}`;
  }
  const seconds = Math.ceil(ms / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  return hours ? `${hours}:${two(minutes)}:${two(seconds % 60)}` : `${minutes}:${two(seconds % 60)}`;
}
