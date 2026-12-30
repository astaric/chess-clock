# CLAUDE.md

Chess clock for two players sharing one phone. Vite + TypeScript, no runtime dependencies. Static site, hosted at https://ura.staric.net.

## Commands

- `npm run dev`: dev server on port 5177 (strict, exposed on the LAN so a phone can connect). Also `dev` in `.claude/launch.json`.
- `npm test`: Vitest, the tests in `src/`.
- `npm run build`: `tsc --noEmit && vite build`. `npm run preview` serves the result.
- The language follows the browser until one is chosen in the settings; `?lang=sl` / `?lang=en` overrides both.

## Architecture

- `src/clock.ts`: the rules, with no timers or page: every call is given the time, so it is tested headless and a late frame costs no accuracy. The first tap (Black's) starts the other side's time and is not a move. The increment is added after each move.
- `src/main.ts` wires it to `index.html`: the halves react to `pointerdown`, not `click`, so a tap counts when the finger lands.
- Time keeps running while the page is hidden. The game is saved on every change and when the page is hidden (`src/storage.ts`), and after a reload it comes back paused. Opening the settings or the new game question pauses it.
- Upright, the top half is turned towards the other player; in landscape both halves are read from the same side.
- `src/awake.ts` keeps the screen on while a game runs (needs HTTPS). `src/sfx.ts`: synthesised sounds. `src/i18n.ts`: all text, Slovene and English.
- Offline: `src/sw.js`, completed by a plugin in `vite.config.ts` into `dist/sw.js` with the list of built files. A new build waits in its own cache, and `src/update.ts` offers a reload, never during a game. Do not add `skipWaiting()` on install. Registered only in a build.

**Deploy:** `.github/workflows/deploy.yml` tests, builds and publishes `dist/` to GitHub Pages on every push to `main`. Keep every URL relative (`base: './'`). DNS is on Cloudflare: an unproxied CNAME `ura` → `astaric.github.io`.
