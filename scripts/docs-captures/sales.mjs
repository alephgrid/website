// Made-up sales for /docs/guides/monthly-report/: the same numbers each time.
//
//   node scripts/docs-captures/sales.mjs    writes public/samples/sales.csv and sales-december.csv
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

let seed = 2026;
const random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const pick = (list) => list[Math.floor(random() * list.length)];
const regions = ['North', 'North', 'North', 'South', 'South', 'East', 'East', 'West'];
const products = [['Desk', 240], ['Chair', 95], ['Lamp', 32], ['Shelf', 130]];
const busy = [0.8, 0.8, 0.95, 0.95, 1, 1.05, 0.9, 0.85, 1.1, 1.15, 1.35, 1.5]; // each month against an average one

const months = busy.map((factor, month) => {
  const days = new Date(Date.UTC(2026, month + 1, 0)).getUTCDate();
  const rows = [];
  for (let day = 1; day <= days; day++) {
    for (let n = Math.round(16 * factor * (0.7 + random() * 0.6)); n > 0; n--) {
      const [product, price] = pick(products);
      const units = 1 + Math.floor(random() * 6);
      rows.push(`2026-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')},${pick(regions)},${product},${units},${(units * price).toFixed(2)}`);
    }
  }
  return rows;
});
const file = (rows) => `date,region,product,units,amount\n${rows.join('\n')}\n`;
export const sales = file(months.slice(0, 11).flat());
export const december = file(months[11]);
/** The total amount of `month` (1 to 12), and of one region in it. */
export const total = (month, region) => months[month - 1].map((r) => r.split(',')).filter((r) => !region || r[1] === region).reduce((sum, r) => sum + Number(r[4]), 0);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const samples = new URL('../../public/samples/', import.meta.url);
  writeFileSync(new URL('sales.csv', samples), sales);
  writeFileSync(new URL('sales-december.csv', samples), december);
  console.log(months.map((m, i) => `${m.length} ${total(i + 1)}`));
}
