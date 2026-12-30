import { defineConfig } from 'cf/config';

// Only static files (dist/), no Worker code. Deployed by Workers Builds, see CLAUDE.md.
export default defineConfig({
  worker: {
    name: 'chess-clock',
    compatibilityDate: '2026-12-30',
    domains: ['ura.staric.net'],
  },
});
