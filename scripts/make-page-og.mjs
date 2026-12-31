// Makes the share pictures of single pages: public/opengraph.png with another headline. Needs no browser.
// Run it after scripts/make-og.mjs, which draws the first picture:
//   node scripts/make-page-og.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { create } from 'fontkitten'; // comes with Astro
import sharp from 'sharp';
import { cards } from '../src/data/cards.mjs';

const at = (/** @type {string} */ path) => fileURLToPath(new URL(path, import.meta.url));
const font = create(readFileSync(at('../src/fonts/Geist-Variable.woff2')));
const SIZE = 88, scale = SIZE / font.unitsPerEm;

// The outlines are weight 400. A thin line of the same colour brings them to the 500 of opengraph.png.
const line = (/** @type {string} */ words, /** @type {number} */ baseline) => {
  let x = 62;
  return [...words].map((letter) => {
    const glyph = font.glyphForCodePoint(letter.codePointAt(0));
    const path = `<path transform="translate(${x.toFixed(2)} ${baseline}) scale(${scale} ${-scale})" d="${glyph.path.toSVG()}"/>`;
    x += glyph.advanceWidth * scale - 0.045 * SIZE;
    return path;
  }).join('');
};

for (const { file, headline } of Object.values(cards)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><path d="M0 135h1200v220H0z"/><g fill="#f4f5f5" stroke="#f4f5f5" stroke-width="${1.3 / scale}">${headline.map((words, i) => line(words, 224 + i * 86)).join('')}</g></svg>`;
  await sharp(at('../public/opengraph.png'))
    .composite([{ input: Buffer.from(svg) }])
    .removeAlpha()
    .png({ compressionLevel: 9 })
    .toFile(at(`../public/${file}`));
  console.log(`wrote ${file}`);
}
