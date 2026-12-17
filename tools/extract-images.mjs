// One-off: pull the embedded WebP images out of the original single-file index.html.
// Usage: node tools/extract-images.mjs [source.html]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';

const src = process.argv[2] ?? 'index.html';
const html = process.argv[2] ? readFileSync(src, 'utf8') : execSync('git show 391506c:index.html', { maxBuffer: 1 << 26 }).toString('utf8');
const NAMES = {
  'Dr. Waseem Sajjad Pitafi': 'dr-waseem.webp',
  'Dr. Waseem Sajjad Pitafi in a suit': 'dr-waseem-suit.webp',
  'Diabetes &amp; Neuromedicine Clinic Jampur logo': 'logo.webp',
};
mkdirSync('assets/img', { recursive: true });
for (const m of html.matchAll(/<img[^>]*>/g)) {
  const tag = m[0];
  const data = tag.match(/src="data:image\/webp;base64,([^"]+)"/)?.[1];
  const alt = tag.match(/alt="([^"]*)"/)?.[1];
  const name = NAMES[alt];
  if (!data || !name) continue;
  const buf = Buffer.from(data, 'base64');
  writeFileSync(`assets/img/${name}`, buf);
  console.log(`${name}\t${buf.length} bytes`);
}
