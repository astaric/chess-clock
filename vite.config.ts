/// <reference types="vitest/config" />
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/** Writes dist/sw.js with a list of everything built, under a cache name that changes with the content. */
function serviceWorker(): Plugin {
  return {
    name: 'service-worker',
    apply: 'build',
    closeBundle() {
      const files = readdirSync('dist', { recursive: true, encoding: 'utf8' })
        .filter((file) => file !== 'sw.js' && statSync(join('dist', file)).isFile())
        .sort();
      const source = readFileSync('src/sw.js', 'utf8');
      const hash = createHash('sha256').update(source);
      for (const file of files) hash.update(file).update(readFileSync(join('dist', file)));
      // The page is saved as './': Cloudflare redirects index.html there, and browsers refuse a redirected response from
      // a service worker when opening a page.
      const urls = files.map((file) => (file === 'index.html' ? './' : file));
      const header = `const CACHE = 'chess-clock-${hash.digest('hex').slice(0, 12)}';\nconst FILES = ${JSON.stringify(urls)};\n`;
      writeFileSync('dist/sw.js', header + source);
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [serviceWorker()],
  server: { host: true, port: 5177, strictPort: true },
  test: { dir: 'src' },
});
