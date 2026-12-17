import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('the routes line sits before any [table], so un-commenting it sets a top-level route', () => {
  const toml = readFileSync(new URL('../worker/wrangler.toml', import.meta.url), 'utf8');
  const routes = toml.search(/^#?\s*routes\s*=/m);
  const firstTable = toml.search(/^\[/m);
  assert.ok(routes >= 0, 'routes line present');
  assert.ok(routes < firstTable, 'routes must come before [vars] / [[ratelimits]]');
});
