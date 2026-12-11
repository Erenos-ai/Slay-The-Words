import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOSSES } from '../src/core/bosses.ts';
import { FLOORS } from '../src/core/map/config.ts';
import { ACTS, actForStage, roman } from '../src/core/run/acts.ts';
import { toLetter } from '../src/core/turkish.ts';
import { WORDS } from '../src/core/WordBank.ts';

test('her kat zorluğunun bir Act kaydı, her Act\'in kendi boss\'u ve görünümü var', () => {
  assert.equal(ACTS.length, FLOORS.length);
  assert.equal(new Set(ACTS.map((a) => a.bossId)).size, ACTS.length);
  assert.equal(new Set(ACTS.map((a) => a.theme.id)).size, ACTS.length);
  for (const act of ACTS) assert.ok(BOSSES[act.bossId]);
});

test('stage değeri doğru Act\'i verir', () => {
  assert.deepEqual([1, 2, 3].map((s) => actForStage(s).number), [1, 2, 3]);
  assert.deepEqual([1, 2, 3].map((s) => roman(actForStage(s).number)), ['I', 'II', 'III']);
  assert.equal(actForStage(9).number, ACTS.length);
});

test('bütün kelimeler klavyeden yazılabilir (şapkalı harf yok)', () => {
  for (const lang of ['tr', 'en'] as const) {
    const bad = WORDS[lang].filter((word) => [...word].some((char) => toLetter(char, lang) !== char));
    assert.deepEqual(bad, [], lang);
  }
});
