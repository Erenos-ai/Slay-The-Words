import type { Card, Rarity } from './Types';

export const CARDS: readonly Card[] = [
  {
    id: 'armor', type: 'defense', build: 'survival', name: { tr: 'Zırh Plakası', en: 'Armor Plate' }, rarity: 'COMMON', maxStacks: 3,
    description: {
      tr: '+1 azami can ve 1 can yenilenir.',
      en: '+1 max health and heal 1.',
    },
    onAcquire: (api) => { api.changeMaxHp(1); api.heal(1); },
  },
  {
    id: 'slow', type: 'utility', build: 'accuracy', name: { tr: 'Yavaşlatma Alanı', en: 'Slowing Field' }, rarity: 'COMMON', maxStacks: 3,
    description: {
      tr: 'Kelimeler %10 daha yavaş ilerler.',
      en: 'Words advance 10% slower.',
    },
    onAcquire: (api) => { api.stats.speedMult *= 0.9; },
  },
  {
    id: 'nanobot', type: 'defense', build: 'survival', name: { tr: 'Onarım Nanobotu', en: 'Mending Ink' }, rarity: 'COMMON', maxStacks: 2,
    description: {
      tr: 'Her savaş başında 1 can yenilenir.',
      en: 'Heal 1 at the start of every fight.',
    },
    createHooks: () => ({ onWaveStart: (_ctx, api) => api.heal(1) }),
  },
  {
    id: 'amplifier', type: 'offense', build: 'speed', name: { tr: 'Skor Yükselteci', en: 'Score Gilding' }, rarity: 'COMMON', maxStacks: 4,
    description: {
      tr: 'Kazanılan skor %25 artar.',
      en: 'Earn 25% more score.',
    },
    onAcquire: (api) => { api.stats.scoreMult *= 1.25; },
  },
  {
    id: 'headstart', type: 'utility', build: 'speed', name: { tr: 'Ön Yükleme', en: 'Head Start' }, rarity: 'COMMON', maxStacks: 2,
    description: {
      tr: 'Her 4 kelimeden birinin ilk harfi hazır yazılmış gelir.',
      en: 'Every 4th word arrives with its first letter written.',
    },
    createHooks: () => {
      let spawned = 0;
      return {
        onWordSpawn: ({ word }) => {
          if (++spawned % 4 === 0 && word.text.length > 2) word.typed = 1;
        },
      };
    },
  },
  {
    id: 'shield', type: 'defense', build: 'survival', name: { tr: 'Kalkan Matrisi', en: 'Ward Matrix' }, rarity: 'RARE', maxStacks: 2,
    description: {
      tr: 'Her savaş başında hasar engelleyen 1 kalkan kazanırsın.',
      en: 'Gain 1 shield at the start of every fight.',
    },
    createHooks: () => ({ onWaveStart: (_ctx, api) => api.addShield(1) }),
  },
  {
    id: 'buffer', type: 'defense', build: 'accuracy', name: { tr: 'Hata Tamponu', en: 'Blotting Paper' }, rarity: 'RARE', maxStacks: 2,
    description: {
      tr: 'Her savaşta ilk 3 hata komboyu sıfırlamaz.',
      en: 'The first 3 mistakes each fight keep your combo.',
    },
    createHooks: () => {
      let left = 3;
      return {
        onWaveStart: () => { left = 3; },
        onKeyMiss: (ctx) => {
          if (!ctx.preventComboReset && left > 0) { left--; ctx.preventComboReset = true; }
        },
      };
    },
  },
  {
    id: 'chain', type: 'offense', build: 'combo', name: { tr: 'Zincir Reaksiyonu', en: 'Chain Reaction' }, rarity: 'RARE', maxStacks: 2,
    description: {
      tr: 'Tamamladığın her 5. kelime en tehlikeli diğer kelimeyi de yok eder.',
      en: 'Every 5th word also destroys the most dangerous other word.',
    },
    createHooks: () => {
      let done = 0;
      return {
        onWordComplete: (_ctx, api) => { if (++done % 5 === 0) api.destroyMostDangerous(); },
      };
    },
  },
  {
    id: 'chrono', type: 'utility', build: 'combo', name: { tr: 'Zaman Bükücü', en: 'Time Binder' }, rarity: 'RARE', maxStacks: 2,
    description: {
      tr: 'Kombo her 20 katına ulaştığında kelimeler 2 saniye donar.',
      en: 'Every 20 combo, words freeze for 2 seconds.',
    },
    createHooks: () => ({
      onKeyHit: ({ combo }, api) => { if (combo % 20 === 0) api.freeze(2); },
    }),
  },
  {
    id: 'repulse', type: 'defense', build: 'combo', name: { tr: 'İtici Dalga', en: 'Repelling Wave' }, rarity: 'RARE', maxStacks: 3,
    description: {
      tr: 'Her tamamlanan kelime diğerlerini biraz sağa geri iter.',
      en: 'Each finished word pushes the others back.',
    },
    createHooks: () => ({ onWordComplete: (_ctx, api) => api.pushBack(12) }),
  },
  {
    id: 'overclock', type: 'offense', build: 'speed', name: { tr: 'Aşırı Hız', en: 'Overdrive' }, rarity: 'CURSED', maxStacks: 2,
    description: {
      tr: 'Skor 2 katına çıkar. RİSK: kelimeler %25 hızlanır.',
      en: 'Double score. RISK: words are 25% faster.',
    },
    onAcquire: (api) => { api.stats.scoreMult *= 2; api.stats.speedMult *= 1.25; },
  },
  {
    id: 'glass', type: 'offense', build: 'accuracy', name: { tr: 'Cam Çekirdek', en: 'Glass Core' }, rarity: 'CURSED', maxStacks: 1,
    description: {
      tr: 'Skor 3 katına çıkar. RİSK: azami can 3 azalır.',
      en: 'Triple score. RISK: max health drops by 3.',
    },
    onAcquire: (api) => {
      api.stats.scoreMult *= 3;
      api.changeMaxHp(-3);
    },
  },
  {
    id: 'blood', type: 'utility', build: 'survival', name: { tr: 'Kan Sözleşmesi', en: 'Blood Pact' }, rarity: 'CURSED', maxStacks: 1,
    description: {
      tr: 'Her 8 kelimede 1 can yenilenir. RİSK: her 12 hatada 1 can kaybedersin.',
      en: 'Heal 1 every 8 words. RISK: lose 1 health every 12 mistakes.',
    },
    createHooks: () => {
      let words = 0;
      let misses = 0;
      return {
        onWordComplete: (_ctx, api) => { if (++words % 8 === 0) api.heal(1); },
        onKeyMiss: (_ctx, api) => { if (++misses % 12 === 0) api.hurt(1); },
      };
    },
  },
  {
    id: 'fog', type: 'offense', build: 'accuracy', name: { tr: 'Sis Perdesi', en: 'Veil of Mist' }, rarity: 'CURSED', maxStacks: 1,
    description: {
      tr: 'Skor 2,5 katına çıkar. RİSK: sağ bölgedeki kelimeler görünmez.',
      en: '2.5x score. RISK: words on the right side are hidden.',
    },
    onAcquire: (api) => { api.stats.scoreMult *= 2.5; api.stats.fogged = true; },
  },
  {
    id: 'sprint', type: 'offense', build: 'speed', name: { tr: 'Rüzgâr Kalemi', en: 'Swift Nib' }, rarity: 'COMMON', maxStacks: 3,
    description: {
      tr: 'Hızlı yazılan kelimeler %25 fazla skor verir.',
      en: 'Fast words give 25% more score.',
    },
    createHooks: () => ({ onWordComplete: (ctx) => { if (ctx.fast) ctx.score *= 1.25; } }),
  },
  {
    id: 'tailwind', type: 'utility', build: 'speed', name: { tr: 'Arka Rüzgâr', en: 'Tailwind' }, rarity: 'RARE', maxStacks: 2,
    description: {
      tr: 'Her hızlı kelime diğer kelimeleri geri iter.',
      en: 'Each fast word pushes the other words back.',
    },
    createHooks: () => ({ onWordComplete: (ctx, api) => { if (ctx.fast) api.pushBack(14); } }),
  },
  {
    id: 'precision', type: 'offense', build: 'accuracy', name: { tr: 'Keskin Uç', en: 'Fine Point' }, rarity: 'COMMON', maxStacks: 3,
    description: {
      tr: 'Hatasız tamamlanan kelimeler %20 fazla skor verir.',
      en: 'Flawless words give 20% more score.',
    },
    createHooks: () => ({ onWordComplete: (ctx) => { if (ctx.flawless) ctx.score *= 1.2; } }),
  },
  {
    id: 'seal', type: 'defense', build: 'accuracy', name: { tr: 'Şifa Mührü', en: 'Healing Seal' }, rarity: 'RARE', maxStacks: 1,
    description: {
      tr: 'Her 8 hatasız kelimede 1 can yenilenir.',
      en: 'Heal 1 every 8 flawless words.',
    },
    createHooks: () => {
      let done = 0;
      return { onWordComplete: (ctx, api) => { if (ctx.flawless && ++done % 8 === 0) api.heal(1); } };
    },
  },
  {
    id: 'metronome', type: 'defense', build: 'combo', name: { tr: 'Metronom', en: 'Metronome' }, rarity: 'COMMON', maxStacks: 2,
    description: {
      tr: 'Kombo her 15 katında kelimeler geri itilir.',
      en: 'Every 15 combo, words are pushed back.',
    },
    createHooks: () => ({ onKeyHit: ({ combo }, api) => { if (combo % 15 === 0) api.pushBack(30); } }),
  },
  {
    id: 'momentum', type: 'offense', build: 'combo', name: { tr: 'İvme Rünü', en: 'Momentum Rune' }, rarity: 'RARE', maxStacks: 1,
    description: {
      tr: 'Her kombo puanı skoru %1 artırır (en fazla %50).',
      en: 'Each combo point adds 1% score (up to 50%).',
    },
    createHooks: () => {
      let combo = 0;
      return {
        onKeyHit: (ctx) => { combo = ctx.combo; },
        onKeyMiss: (_ctx, api) => { combo = api.combo; },
        onWordComplete: (ctx) => { ctx.score *= 1 + Math.min(combo, 50) / 100; },
      };
    },
  },
];

const WEIGHTS: Record<Rarity, number> = { COMMON: 6, RARE: 3, CURSED: 1.6 };

/** Nadirliğe göre ağırlıklı, tekrarsız `count` kart çeker. */
export function drawCards(
  count: number, stacks: ReadonlyMap<string, number>, rng: () => number = Math.random, minRare = false,
): Card[] {
  const pool = CARDS.filter((c) =>
    (stacks.get(c.id) ?? 0) < c.maxStacks && !(minRare && c.rarity === 'COMMON'));
  const picked: Card[] = [];
  while (picked.length < count && pool.length > 0) {
    let roll = rng() * pool.reduce((sum, c) => sum + WEIGHTS[c.rarity], 0);
    const index = pool.findIndex((c) => (roll -= WEIGHTS[c.rarity]) <= 0);
    picked.push(...pool.splice(Math.max(index, 0), 1));
  }
  return picked;
}
