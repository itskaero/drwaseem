// Fails when the home page's HTML + CSS + JS (gzipped) exceeds the budget. Fonts and images excluded.
import { readFileSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const LIMIT_KB = 120;
const html = readFileSync('index.html', 'utf8');
const local = (u) => u.startsWith('/') && !u.startsWith('//');
const css = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g)].map((m) => m[1]).filter(local);
const queue = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => m[1]).filter(local);
const js = new Set();
while (queue.length) {
  const u = queue.shift();
  if (js.has(u) || !existsSync(`.${u}`)) continue;
  js.add(u);
  const src = readFileSync(`.${u}`, 'utf8');
  for (const m of src.matchAll(/(?:import|from)\s*['"](\.{1,2}\/[^'"]+)['"]/g)) queue.push(new URL(m[1], `http://x${u}`).pathname);
}
const files = ['/index.html', ...css, ...js];
let total = 0;
for (const f of files) {
  const gz = gzipSync(readFileSync(`.${f}`)).length;
  total += gz;
  console.log(`${(gz / 1024).toFixed(1).padStart(6)} KB  ${f}`);
}
const kb = total / 1024;
console.log(`home: ${kb.toFixed(1)} KB gz (limit ${LIMIT_KB})`);
process.exit(kb <= LIMIT_KB ? 0 : 1);
