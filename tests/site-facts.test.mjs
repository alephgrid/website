// Facts that must not slip back: who can reach the quick start, and pictures that exist.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { cards } from '../src/data/cards.mjs';
import { dockerLines } from '../src/lib/downloads.mjs';

const root = new URL('../', import.meta.url);

test('the Docker quick start is open to this computer only', () => {
  assert.match(dockerLines.join('\n'), /-p 127\.0\.0\.1:7878:7878/);
});

test('no page tells a reader to open the port to the whole network', () => {
  for (const folder of ['src/pages/', 'src/components/', 'src/lib/', 'src/content/docs/']) {
    for (const name of readdirSync(new URL(folder, root), { recursive: true })) {
      if (!/\.(astro|mjs|ts|mdx?)$/.test(name)) continue;
      const lines = readFileSync(new URL(folder + name, root), 'utf8').split('\n');
      for (const line of lines) if (/-p 7878:7878/.test(line)) assert.match(line, /the whole network can reach/, `${folder}${name}`);
    }
  }
});

test('every share picture of a page exists', () => {
  for (const { file } of Object.values(cards)) assert.ok(existsSync(new URL(`public/${file}`, root)), file);
});
