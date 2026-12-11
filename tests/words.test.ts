import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FLOORS, LENGTH_BUCKETS } from '../src/core/map/config.ts';
import { createRng } from '../src/core/map/rng.ts';
import { WORDS } from '../src/core/WordBank.ts';
import { pickBossWord, pickEnemyWord } from '../src/core/wordPicker.ts';

const none = { used: new Set<string>(), onScreen: [] };

test('havuzlar her uzunluk için yeterli (TR ve EN)', () => {
  for (const [lang, words] of Object.entries(WORDS)) {
    for (const [min, max] of LENGTH_BUCKETS) {
      const count = words.filter((w) => w.length >= min && w.length <= max).length;
      assert.ok(count >= (max <= 3 ? 20 : 40), `${lang} ${min}-${max}: ${count}`);
    }
    assert.ok(words.filter((w) => w.length >= 5 && w.length <= 10).length >= 200, lang);
  }
});

test('normal kelime dağılımı yapılandırmaya uyar', () => {
  for (const lang of ['tr', 'en'] as const) {
    const rng = createRng('dagilim', lang);
    const counts = [0, 0, 0, 0];
    for (let i = 0; i < 8000; i++) {
      const word = pickEnemyWord(WORDS[lang], 1, 1, none, 0, rng);
      counts[LENGTH_BUCKETS.findIndex(([a, b]) => word.length >= a && word.length <= b)]! += 1;
    }
    FLOORS[0].lengths.forEach((share, i) => assert.ok(Math.abs(counts[i]! / 80 - share) < 3, `${lang} ${counts}`));
  }
});

test('boss asla 5 harften kısa kelime üretmez ve uzunluk değişir', () => {
  for (const lang of ['tr', 'en'] as const) {
    for (let floor = 1; floor <= FLOORS.length; floor++) {
      for (let phase = 1; phase <= 3; phase++) {
        const rng = createRng(lang, `${floor}-${phase}`);
        const used = new Set<string>();
        const lengths = new Set<number>();
        for (let i = 0; i < 400; i++) {
          const word = pickBossWord(WORDS[lang], floor, phase, { used, onScreen: [] }, () => 0, 0, rng);
          assert.ok(word.length >= 5, `${lang} ${word}`);
          if (i < 40) assert.ok(!used.has(word), `tekrar: ${word}`);
          used.add(word);
          lengths.add(word.length);
        }
        assert.ok(lengths.size >= 3);
      }
    }
  }
});
