// Static build: content/*.json + src/*.html → index.html, amraz/*.html, doctor/index.html
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { renderChapter, renderEmergencySheet, inlineArt, renderPage, renderHomeBody } from './render.mjs';

const ROOT = new URL('../', import.meta.url);
const json = (rel) => JSON.parse(readFileSync(new URL(rel, ROOT), 'utf8'));
const write = (rel, html) => {
  const file = new URL(rel, ROOT);
  mkdirSync(new URL('./', file), { recursive: true });
  writeFileSync(file, html.replace(/\r\n/g, '\n'));
};

export function loadContent() {
  const chapters = readdirSync(new URL('content/chapters/', ROOT))
    .filter((f) => f.endsWith('.json'))
    .map((f) => json(`content/chapters/${f}`))
    .sort((a, b) => a.order - b.order);
  return { chapters, clinic: json('content/clinic.json'), emergency: json('content/emergency.json'), homeCare: json('content/home-care.json') };
}

export function build() {
  const content = loadContent();
  const common = { clinic: content.clinic, emergencySheet: renderEmergencySheet(content.emergency), art: { heart: inlineArt('heart-ecg') } };
  content.chapters.forEach((c, i) => {
    write(`amraz/${c.slug}.html`, renderChapter(c, { common, prev: content.chapters[i - 1], next: content.chapters[i + 1], index: i + 1, total: content.chapters.length }));
  });
  write('index.html', renderPage('home', {
    ...common,
    title: `${content.clinic.name.ur} | ${content.clinic.name.en}`,
    description: 'Diabetes, stroke, epilepsy, headache and nerve care in Jampur. Dr. Waseem Sajjad Pitafi, Saturday and Sunday. Book online, call 0316 3368734.',
    path: '/',
    body: renderHomeBody(content),
  }));
  write('doctor/index.html', renderPage('doctor', {
    ...common,
    robots: '<meta name="robots" content="noindex,nofollow">',
    title: `Doctor list | ${content.clinic.name.en}`,
    description: 'Private list for the clinic doctors.',
    path: '/doctor/',
  }));
  return { content, common };
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('build.mjs')) {
  build();
  console.log('built');
}
