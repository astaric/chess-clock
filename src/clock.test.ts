import { describe, expect, it } from 'vitest';
import { Clock, format } from './clock';

const game = (minutes = 5, increment = 3) => new Clock({ minutes, increment });

describe('clock', () => {
  it('starts the other side on the first tap, with no move and no increment', () => {
    const c = game();
    c.tap(0, 1000);
    expect([c.turn, c.moves]).toEqual([1, [0, 0]]);
    expect(c.remaining(1, 3000)).toBe(298_000);
    expect(c.remaining(0, 3000)).toBe(300_000);
  });

  it('adds the increment and passes the turn', () => {
    const c = game();
    c.tap(0, 0);
    expect(c.tap(1, 10_000)).toBe(true);
    expect(c.remaining(1, 60_000)).toBe(293_000);
    expect(c.remaining(0, 12_000)).toBe(298_000);
    expect(c.moves).toEqual([0, 1]);
  });

  it('ignores a tap by the side whose time is not running', () => {
    const c = game();
    c.tap(0, 0);
    expect(c.tap(0, 500)).toBe(false);
    expect(c.turn).toBe(1);
  });

  it('stands still while paused', () => {
    const c = game();
    c.tap(0, 0);
    c.pause(10_000);
    expect(c.tap(1, 20_000)).toBe(false);
    c.resume(100_000);
    expect(c.remaining(1, 101_000)).toBe(289_000);
  });

  it('ends once when the time is up, even if a late tap comes before the check', () => {
    const c = game(1, 5);
    c.tap(0, 0);
    expect(c.check(59_999)).toBe(false);
    expect(c.tap(1, 60_000)).toBe(false);
    expect([c.phase, c.turn, c.remaining(1, 99_000), c.check(99_000)]).toEqual(['over', 1, 0, false]);
  });

  it('gives no time back if the system clock jumps backwards', () => {
    const c = game();
    c.tap(0, 10_000);
    expect(c.remaining(1, 0)).toBe(300_000);
  });

  it('comes back paused after the page was closed', () => {
    const c = game();
    c.tap(0, 0);
    c.tap(1, 10_000);
    const back = Clock.restore(JSON.parse(JSON.stringify(c.snapshot(15_000))))!;
    expect([back.phase, back.turn, back.moves]).toEqual(['paused', 0, [0, 1]]);
    expect(back.remaining(0, 999_999)).toBe(295_000);
  });

  it('rejects damaged saves', () => {
    for (const bad of [null, {}, 5, { ...game().snapshot(0) }, { ...game().snapshot(0), phase: 'paused', turn: 7 }]) {
      expect(Clock.restore(bad)).toBeNull();
    }
  });
});

it('formats, rounding up', () => {
  expect([300_000, 299_999, 299_000, 3_600_000, 5_400_000, 3_599_001].map(format))
    .toEqual(['5:00', '5:00', '4:59', '1:00:00', '1:30:00', '1:00:00']);
  expect([20_000, 19_950, 19_900, 9_450, 1, 0].map(format))
    .toEqual(['0:20', '0:20', '0:19.9', '0:09.5', '0:00.1', '0:00.0']);
});
