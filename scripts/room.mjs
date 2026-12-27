#!/usr/bin/env node

/**
 * Makes the 3D room the home page. Runs after scripts/prerender.mjs.
 *
 * The room itself is built in its own project, which puts it here:
 *   room/index.html          the page
 *   public/room/<version>/   everything it loads
 *
 * What it does:
 *   1. Keeps the shell of this app as dist/app.html, where netlify.toml sends every address without a file
 *   2. Puts the room at dist/index.html
 *   3. Lists all notebooks in dist/notebooks.json, for the monitor in the room
 */

import { copyFileSync, writeFileSync } from 'fs';
import { createServer } from 'vite';

copyFileSync('dist/404.html', 'dist/app.html');
copyFileSync('room/index.html', 'dist/index.html');

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  const { notebooks } = await vite.ssrLoadModule('/src/content/index.js');
  const list = notebooks.map(({
    slug, title, date, tags,
  }) => ({
    slug, title, date, tags,
  }));
  writeFileSync('dist/notebooks.json', JSON.stringify(list));
  console.log(`🚪 The room is the home page, ${list.length} notebooks listed for it.`);
} finally {
  await vite.close();
}
