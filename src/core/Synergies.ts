import type { Build, BuildCounts, OwnedCard, Synergy } from './Types';

export const BUILDS: readonly Build[] = ['speed', 'accuracy', 'combo', 'survival'];

/** Kelime "hızlı" sayılır: ilk harften sonra harf başına en çok bu kadar saniye. */
export const FAST_SECONDS_PER_LETTER = 0.28;

export const SYNERGIES: readonly Synergy[] = [
  {
    build: 'speed', need: 2,
    description: { tr: 'Hızlı kelimeler +%30 skor.', en: 'Fast words: +30% score.' },
    createHooks: () => ({ onWordComplete: (ctx) => { if (ctx.fast) ctx.score *= 1.3; } }),
  },
  {
    build: 'speed', need: 3,
    description: { tr: 'Hızlı kelimeler diğerlerini geri iter.', en: 'Fast words push the others back.' },
    createHooks: () => ({ onWordComplete: (ctx, api) => { if (ctx.fast) api.pushBack(20); } }),
  },
  {
    build: 'accuracy', need: 2,
    description: { tr: 'Hatasız kelimeler +%25 skor.', en: 'Flawless words: +25% score.' },
    createHooks: () => ({ onWordComplete: (ctx) => { if (ctx.flawless) ctx.score *= 1.25; } }),
  },
  {
    build: 'accuracy', need: 3,
    description: { tr: 'Art arda 6 hatasız kelime 1 kalkan verir.', en: '6 flawless words in a row grant 1 shield.' },
    createHooks: () => {
      let streak = 0;
      return {
        onKeyMiss: () => { streak = 0; },
        onWordComplete: (ctx, api) => {
          streak = ctx.flawless ? streak + 1 : 0;
          if (streak > 0 && streak % 6 === 0) api.addShield(1);
        },
      };
    },
  },
  {
    build: 'combo', need: 2,
    description: { tr: 'Kombo her 12 katında kelimeler geri itilir.', en: 'Every 12 combo pushes words back.' },
    createHooks: () => ({ onKeyHit: ({ combo }, api) => { if (combo % 12 === 0) api.pushBack(40); } }),
  },
  {
    build: 'combo', need: 3,
    description: { tr: 'Kombo 25 ve üzerindeyken +%50 skor.', en: 'At 25+ combo: +50% score.' },
    createHooks: () => {
      let combo = 0;
      return {
        onKeyHit: (ctx) => { combo = ctx.combo; },
        onKeyMiss: (_ctx, api) => { combo = api.combo; },
        onWordComplete: (ctx) => { if (combo >= 25) ctx.score *= 1.5; },
      };
    },
  },
  {
    build: 'survival', need: 2,
    description: { tr: '+1 azami can ve 1 can yenilenir.', en: '+1 max health and heal 1.' },
    onAcquire: (api) => { api.changeMaxHp(1); api.heal(1); },
  },
  {
    build: 'survival', need: 3,
    description: { tr: 'Her savaş başında 1 kalkan.', en: '1 shield at the start of every fight.' },
    createHooks: () => ({ onWaveStart: (_ctx, api) => api.addShield(1) }),
  },
];

/** Her yapıdan kaç FARKLI kart olduğunu sayar; kopyalar sinerjiyi ilerletmez. */
export function countBuilds(owned: readonly Readonly<OwnedCard>[]): BuildCounts {
  const counts: Record<Build, number> = { speed: 0, accuracy: 0, combo: 0, survival: 0 };
  for (const { card } of owned) counts[card.build]++;
  return counts;
}
