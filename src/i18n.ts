export type Lang = 'sl' | 'en';

const en = {
  title: 'Chess clock',
  start: 'Black taps here to start',
  moves: (n: number) => `Moves: ${n}`,
  paused: 'Paused',
  timeUp: 'Time is up',
  pause: 'Pause',
  resume: 'Resume',
  newGame: 'New game',
  settings: 'Settings',
  control: 'Time per player',
  minutes: 'Minutes',
  increment: 'Seconds added per move',
  sound: 'Sound',
  language: 'Language',
  confirm: 'Start a new game? The current times will be lost.',
  losesGame: 'A new time starts a new game.',
  cancel: 'Cancel',
  done: 'Done',
  updateReady: 'New version available',
  reload: 'Reload',
  half: ['Top player', 'Bottom player'],
};

const sl: typeof en = {
  title: 'Šahovska ura',
  start: 'Črni tapne tukaj za začetek',
  moves: (n) => `Poteze: ${n}`,
  paused: 'Premor',
  timeUp: 'Čas je potekel',
  pause: 'Premor',
  resume: 'Nadaljuj',
  newGame: 'Nova igra',
  settings: 'Nastavitve',
  control: 'Čas na igralca',
  minutes: 'Minute',
  increment: 'Dodane sekunde na potezo',
  sound: 'Zvok',
  language: 'Jezik',
  confirm: 'Začnem novo igro? Trenutni časi bodo izgubljeni.',
  losesGame: 'Nov čas začne novo igro.',
  cancel: 'Prekliči',
  done: 'Končano',
  updateReady: 'Na voljo je nova različica',
  reload: 'Osveži',
  half: ['Zgornji igralec', 'Spodnji igralec'],
};

export let lang: Lang;
export let t: typeof en;

export function setLang(chosen: Lang): void {
  lang = chosen;
  t = { en, sl }[chosen];
}

/** `?lang=sl` or `?lang=en` in the address, else the choice in the settings, else the browser's language. */
export function initLang(saved?: Lang): void {
  const wanted = new URLSearchParams(location.search).get('lang') ?? saved ?? navigator.language;
  setLang(wanted.toLowerCase().startsWith('sl') ? 'sl' : 'en');
}
