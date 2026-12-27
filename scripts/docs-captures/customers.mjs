// The sample data of the guide about agents: 6,000 made-up customers. The generator is seeded, so every run
// gives the same file, which is also published as public/samples/customers.csv:
//
//   node scripts/docs-captures/customers.mjs > public/samples/customers.csv
import { pathToFileURL } from 'node:url';

const first = ['Ada', 'Ben', 'Clara', 'Dan', 'Elif', 'Femi', 'Greta', 'Hugo', 'Ines', 'Jon', 'Kira', 'Luca', 'Mona', 'Nils', 'Olga', 'Pavel', 'Rosa', 'Sven', 'Tara', 'Yuki'];
const last = ['Adler', 'Bakker', 'Costa', 'Dubois', 'Eriksen', 'Fischer', 'Garcia', 'Horvat', 'Ivanov', 'Jensen', 'Kaya', 'Lindt', 'Moreau', 'Novak', 'Okafor', 'Peeters', 'Rossi', 'Silva', 'Tanaka', 'Weber'];
const countries = ['Germany', 'France', 'Spain', 'Italy', 'Poland'];

let seed = 20261228;
const draw = (n) => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return Math.floor((seed / 2 ** 32) * n); };
const lines = ['customer_id,name,country,spent'];
export const counts = { typo: 0, small: 0, test: 0 };
for (let id = 1; id <= 6000; id++) {
  let country = countries[draw(5)];
  let name = `${first[draw(20)]} ${last[draw(20)]}`;
  const r = draw(100);
  if (country === 'Germany' && r < 20) { country = 'Germny'; counts.typo++; }
  else if (r >= 70) { country = country.toLowerCase(); counts.small++; }
  if (id > 5988) { name = 'Test Test'; counts.test++; }
  lines.push(`${id},${name},${country},${(draw(90000) / 100 + 10).toFixed(2)}`);
}
export const customers = `${lines.join('\n')}\n`;
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) { process.stdout.write(customers); console.error(counts); }
