import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const j = (p) => JSON.parse(readFileSync(new URL(p, root), 'utf8'));
const chapters = readdirSync(new URL('content/chapters/', root)).map((f) => j(`content/chapters/${f}`));
const clinic = j('content/clinic.json');
const emergency = j('content/emergency.json');

const DRAWINGS = [...chapters.map((c) => c.art), 'heart-ecg', 'clinic'];
const ICONS = new Set([
  ...chapters.flatMap((c) => [c.icon, ...c.signs.map((s) => s.icon)]),
  'stethoscope',
  ...clinic.services.map((s) => s.icon),
  ...emergency.stroke.items.map((s) => s.icon),
]);
const drawing = (n) => new URL(`assets/art/${n}.svg`, root);
const icon = (n) => new URL(`assets/art/icons/${n}.svg`, root);

function checkSvg(file, viewBox, maxBytes) {
  assert.ok(existsSync(file), `missing ${file.pathname}`);
  const s = readFileSync(file, 'utf8');
  assert.match(s, new RegExp(`^<svg[^>]+viewBox="${viewBox}"`), `${file.pathname} viewBox`);
  assert.match(s.trim(), /<\/svg>$/);
  assert.doesNotMatch(s, /<script|<style| on[a-z]+=|href="http/i, `${file.pathname} unsafe content`);
  assert.ok(statSync(file).size <= maxBytes, `${file.pathname} is ${statSync(file).size} bytes`);
  return s;
}

test('every drawing exists, is safe and small, with exactly one loop', () => {
  for (const n of DRAWINGS) {
    const s = checkSvg(drawing(n), '0 0 320 240', 8192);
    assert.equal((s.match(/\bloop-[a-z]+/g) || []).length, 1, `${n} loop count`);
  }
});

test('every icon exists, is safe and small, uses currentColor', () => {
  for (const n of ICONS) {
    const s = checkSvg(icon(n), '0 0 76 76', 2048);
    assert.match(s, /currentColor/, `${n} currentColor`);
  }
});
