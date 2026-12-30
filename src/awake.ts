let wanted = false;
let asking = false;
let lock: WakeLockSentinel | null = null;

async function update(): Promise<void> {
  if (asking || !('wakeLock' in navigator)) return;
  if (!wanted) {
    void lock?.release();
    lock = null;
    return;
  }
  if ((lock && !lock.released) || document.visibilityState !== 'visible') return;
  asking = true;
  try {
    lock = await navigator.wakeLock.request('screen');
  } catch {
    /* refused, for example in battery saver: the next tap asks again */
  } finally {
    asking = false;
  }
  if (!wanted) void update();
}

/** Keeps the screen on while a game runs, however long a player thinks. Needs HTTPS (or localhost). */
export function keepAwake(on: boolean): void {
  wanted = on;
  void update();
}

// The browser lets go whenever the page is hidden.
document.addEventListener('visibilitychange', () => void update());
