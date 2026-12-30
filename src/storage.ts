import { Clock, isControl, type Control } from './clock';
import type { Lang } from './i18n';

export interface Settings { control: Control; sound: boolean; lang?: Lang }

function read(key: string): any {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null; // private mode or a damaged value
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* not saved */
  }
}

export function loadSettings(): Settings {
  const saved = read('settings');
  return {
    control: isControl(saved?.control) ? saved.control : { minutes: 5, increment: 3 },
    sound: saved?.sound !== false,
    lang: saved?.lang === 'sl' || saved?.lang === 'en' ? saved.lang : undefined,
  };
}

export const saveSettings = (settings: Settings) => write('settings', settings);
export const loadGame = () => Clock.restore(read('game'));
export const saveGame = (clock: Clock, now: number) => write('game', clock.snapshot(now));
