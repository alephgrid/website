// Made-up parcels for /docs/guides/own-function/: the same rows each time.
//
//   node scripts/docs-captures/parcels.mjs    writes public/samples/parcels.csv
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

let seed = 77;
const random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
const pick = (list) => list[Math.floor(random() * list.length)];
const boxes = [[20, 15, 10], [30, 20, 15], [40, 30, 20], [60, 40, 40], [35, 25, 5], [25, 25, 25], [80, 40, 30], [50, 40, 30]];
// The ways in which people type a size.
const ways = [
  ([a, b, c]) => `${a} x ${b} x ${c} cm`,
  ([a, b, c]) => `${a}x${b}x${c}cm`,
  ([a, b, c]) => `${a * 10} x ${b * 10} x ${c * 10} mm`,
  ([a, b, c]) => `${a / 100} × ${b / 100} × ${c / 100} m`,
  ([a, b, c]) => `${a}*${b}*${c}`,
];
const rows = [];
for (let id = 1; id <= 3000; id++) {
  const box = pick(boxes);
  const litres = (box[0] * box[1] * box[2]) / 1000;
  const weight = Math.max(0.2, litres * (0.05 + random() * 0.35)).toFixed(1);
  const size = id % 250 === 6 ? 'tube' : (id === 1 ? ways[0] : pick(ways))(box);
  rows.push(`${id},${size},${weight},${random() < 0.2 ? 'yes' : 'no'}`);
}
export const parcels = `parcel_id,size,weight,express\n${rows.join('\n')}\n`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(new URL('../../public/samples/parcels.csv', import.meta.url), parcels);
  console.log(rows.length, new Set(rows.map((r) => r.split(',')[1])).size, rows.slice(0, 12));
}
