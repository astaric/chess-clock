import './style.css';
import { keepAwake } from './awake';
import { Clock, format, TENTHS_MS, type Control, type Side } from './clock';
import { initLang, lang, setLang, t, type Lang } from './i18n';
import { alarm, press, unlockAudio } from './sfx';
import { loadGame, loadSettings, saveGame, saveSettings } from './storage';
import { watchForUpdate } from './update';

const PRESETS: Control[] = [[1, 0], [3, 0], [3, 2], [5, 0], [5, 3], [10, 0], [10, 5], [15, 10]]
  .map(([minutes, increment]) => ({ minutes, increment }));
const MINUTES = [1, 2, 3, 4, 5, 7, 10, 12, 15, 20, 25, 30, 45, 60, 90, 120];
const INCREMENTS = [0, 1, 2, 3, 5, 8, 10, 15, 20, 30, 45, 60];

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const $clock = $('clock');
const $menu = $<HTMLDialogElement>('menu');
const $confirm = $<HTMLDialogElement>('confirm');
const $minutes = $<HTMLSelectElement>('minutes');
const $increment = $<HTMLSelectElement>('increment');
const $sound = $<HTMLInputElement>('sound');
const $language = $<HTMLSelectElement>('language');
const halves = [...document.querySelectorAll<HTMLButtonElement>('.half')].map((el) => ({
  el,
  time: el.querySelector<HTMLElement>('.time')!,
  note: el.querySelector<HTMLElement>('.note')!,
}));

const settings = loadSettings();
initLang(settings.lang);
let clock = loadGame() ?? new Clock(settings.control);
let applyUpdate: (() => void) | null = null;
let frame = 0;

function setText(el: HTMLElement, text: string): void {
  if (el.textContent !== text) el.textContent = text;
}

function drawTimes(now: number): void {
  halves.forEach(({ el, time }, i) => {
    const left = clock.remaining(i as Side, now);
    const text = format(left);
    setText(time, text);
    time.classList.toggle('long', text.length > 5);
    el.classList.toggle('low', left <= TENTHS_MS);
  });
}

/** Draws everything. While a game runs, `run` then draws only the times. */
function draw(): void {
  const { phase, turn, moves } = clock;
  drawTimes(Date.now());
  $clock.className = phase;
  halves.forEach(({ el, note }, i) => {
    el.classList.toggle('active', turn === i && phase !== 'over');
    el.classList.toggle('over', turn === i && phase === 'over');
    const state = phase === 'ready' ? t.start
      : turn === i && phase === 'over' ? t.timeUp
      : turn === i && phase === 'paused' ? t.paused
      : t.moves(moves[i]);
    setText(note, state);
    el.setAttribute('aria-label', `${t.half[i]}, ${format(clock.remaining(i as Side, Date.now()))}, ${state}`);
  });
  const running = phase === 'running';
  $('pause-icon').setAttribute('d', running ? 'M8 5v14M16 5v14' : 'M7 5l12 7-12 7z');
  $('pause').setAttribute('aria-label', running ? t.pause : t.resume);
  $<HTMLButtonElement>('pause').disabled = !running && phase !== 'paused';
  $<HTMLButtonElement>('new').disabled = phase === 'ready';
  // Not while the time runs. A paused game is kept over the reload.
  $('update').hidden = !applyUpdate || running;
}

/** After every change of the state: keeps it, draws it and starts or stops the frames. */
function changed(): void {
  saveGame(clock, Date.now());
  draw();
  keepAwake(clock.phase === 'running');
  cancelAnimationFrame(frame);
  if (clock.phase === 'running') frame = requestAnimationFrame(run);
}

function run(): void {
  const now = Date.now();
  if (clock.check(now)) {
    if (settings.sound) alarm();
    navigator.vibrate?.([300, 150, 300, 150, 300]);
    changed();
    return;
  }
  drawTimes(now);
  frame = requestAnimationFrame(run);
}

function tap(side: Side): void {
  if (settings.sound) unlockAudio();
  const wasRunning = clock.phase === 'running';
  if (clock.tap(side, Date.now())) {
    if (settings.sound) press(side);
    navigator.vibrate?.(15);
    changed();
  } else if (wasRunning && clock.phase === 'over') {
    // The time ran out just before this tap, between two frames.
    if (settings.sound) alarm();
    changed();
  }
}

function togglePause(): void {
  if (clock.phase === 'running') clock.pause(Date.now());
  else clock.resume(Date.now());
  changed();
}

function pause(): void {
  if (clock.phase === 'running') togglePause();
}

function newGame(): void {
  clock = new Clock(settings.control);
  changed();
}

function translate(): void {
  document.documentElement.lang = lang;
  document.title = t.title;
  document.querySelectorAll<HTMLElement>('[data-t]').forEach((el) => {
    el.textContent = t[el.dataset.t as 'done'];
  });
  $('new').setAttribute('aria-label', t.newGame);
  $('gear').setAttribute('aria-label', t.settings);
  $menu.setAttribute('aria-label', t.settings);
  $confirm.setAttribute('aria-label', t.newGame);
  $('update-text').textContent = t.updateReady;
  $('reload').textContent = t.reload;
}

// --- The two halves. They react when the finger lands, not when it lifts.
halves.forEach(({ el }, i) => {
  el.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    tap(i as Side);
  });
  // A click with no pointer comes from a screen reader; the keyboard is handled below.
  el.addEventListener('click', (event) => {
    if (event.detail === 0) tap(i as Side);
  });
});
// iOS lets sound start only when the finger lifts.
window.addEventListener('pointerup', () => settings.sound && unlockAudio());
$clock.addEventListener('contextmenu', (event) => event.preventDefault());

window.addEventListener('keydown', (event) => {
  if (event.repeat || $menu.open || $confirm.open || (event.target as Element).closest?.('#bar, #update')) return;
  if (event.code === 'Space') {
    event.preventDefault(); // else it would also click the half in focus
    if (clock.phase === 'ready') tap(0);
    else if (clock.phase === 'running') tap(clock.turn!);
  } else if (event.code === 'KeyP') togglePause();
});

// --- The bar between them.
$('pause').addEventListener('click', togglePause);
$('new').addEventListener('click', () => {
  if (clock.phase === 'over') return newGame();
  pause();
  $confirm.returnValue = '';
  $confirm.showModal();
});
$confirm.addEventListener('close', () => {
  if ($confirm.returnValue === 'yes') newGame();
});
$('reload').addEventListener('click', () => applyUpdate?.());

// --- Settings. A new time control takes effect when they close.
let chosen = settings.control;

function drawMenu(): void {
  const select = (el: HTMLSelectElement, values: number[], value: number) => {
    el.replaceChildren(...values.map((n) => new Option(String(n), String(n), false, n === value)));
  };
  select($minutes, MINUTES, chosen.minutes);
  select($increment, INCREMENTS, chosen.increment);
  [...$('presets').children].forEach((el, i) => {
    el.setAttribute('aria-pressed', String(same(PRESETS[i], chosen)));
  });
  $('warning').hidden = clock.phase === 'ready' || clock.phase === 'over' || same(chosen, clock.control);
  $sound.checked = settings.sound;
  $language.value = lang;
}

const same = (a: Control, b: Control) => a.minutes === b.minutes && a.increment === b.increment;

function choose(control: Control): void {
  chosen = control;
  drawMenu();
}

$('presets').append(...PRESETS.map((preset) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = `${preset.minutes}+${preset.increment}`;
  button.addEventListener('click', () => choose(preset));
  return button;
}));
$minutes.addEventListener('change', () => choose({ ...chosen, minutes: Number($minutes.value) }));
$increment.addEventListener('change', () => choose({ ...chosen, increment: Number($increment.value) }));
$sound.addEventListener('change', () => {
  settings.sound = $sound.checked;
  saveSettings(settings);
});
$language.addEventListener('change', () => {
  settings.lang = $language.value as Lang;
  setLang(settings.lang);
  saveSettings(settings);
  translate();
  draw();
});
$('gear').addEventListener('click', () => {
  pause();
  chosen = clock.control;
  drawMenu();
  $menu.showModal();
});
$menu.addEventListener('close', () => {
  if (same(chosen, clock.control)) return;
  settings.control = chosen;
  saveSettings(settings);
  newGame();
});

// A hidden page may be closed without notice. The time keeps running meanwhile, as on a real clock.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saveGame(clock, Date.now());
});

translate();
draw();
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  watchForUpdate((apply) => {
    applyUpdate = apply;
    draw();
  }).catch(() => { /* works without it, only not offline */ });
}
