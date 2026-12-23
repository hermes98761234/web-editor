import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { uk } from '../src/ui/i18n.ts';

test('every translatable UI string has a Ukrainian translation', () => {
  const files = readdirSync('src/ui', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.tsx'));
  const keys = files.flatMap((f) =>
    [...readFileSync(`src/ui/${f}`, 'utf8').matchAll(/\b(?:t|setStatus)\((['"])((?:\\.|(?!\1).)*)\1/g)].map((m) => m[2]),
  );
  assert.ok(keys.length > 100, `only ${keys.length} strings found`);
  assert.deepEqual(keys.filter((k) => !(k in uk)), []);
});
