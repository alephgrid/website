// The sample data of the docs: 24,000 made-up orders. The generator is seeded, so every run gives the
// same file. `sample` is also published as public/samples/orders.csv, for readers who follow along.
const ROWS = 24_000;
export const regions = ['North', 'South', 'East', 'West'];
const products = [['Mug', 8.5], ['Lamp', 38.5], ['Chair', 89], ['Clock', 24.75], ['Basket', 15.2], ['Blanket', 42], ['Notebook', 4.25], ['Backpack', 64], ['Umbrella', 17.9]];

let seed = 20260101;
const draw = (n) => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return Math.floor((seed / 2 ** 32) * n); };
const cents = Object.fromEntries(regions.map((r) => [r, 0]));
const lines = ['date,region,product,amount'];
for (let i = 0; i < ROWS; i++) {
  const day = new Date(Date.UTC(2026, 0, 1 + draw(334))).toISOString().slice(0, 10);
  const region = regions[draw(4)];
  const [product, price] = products[draw(products.length)];
  const amount = Math.round(price * 100) * (1 + draw(6));
  cents[region] += amount;
  lines.push(`${day},${region},${product},${(amount / 100).toFixed(2)}`);
}

export const sample = `${lines.join('\n')}\n`;
/** The total of each region, as the app shows it: "628,409.55". */
export const totals = Object.fromEntries(regions.map((r) => [r, (cents[r] / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })]));
