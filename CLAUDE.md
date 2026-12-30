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
- Offline: `src/sw.js`, completed by a plugin in `vite.config.ts` into `dist/sw.js` with the list of built files. A new build waits in its own cache, and `src/update.ts` offers a reload, hidden while the time runs (a paused game survives it). Do not add `skipWaiting()` on install. Registered only in a build.

**Deploy:** Cloudflare Workers Builds watches the GitHub repo and deploys every push to `main` as a Worker with static files only (no Worker code). `cloudflare.config.ts` sets its name and domain; Cloudflare manages the DNS record and certificate of `ura.staric.net` itself, so do not add one by hand. A redirect rule on the `staric.net` zone, for this host only, sends HTTP to HTTPS. The commands are set in the dashboard, under the Worker's Settings > Builds: build `npm test && npm run build`, deploy `npx cf deploy ./dist`. Keep every URL relative (`base: './'`). Cloudflare redirects `/index.html` to `/`, so the service worker saves the page as `./`; saved as `index.html` it would not open on the second visit.
