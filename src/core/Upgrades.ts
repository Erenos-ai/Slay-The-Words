// Kart geliştirmeleri: her kopya bir kez geliştirilebilir; etkisi kartın kendi etkisine EKLENİR.
import type { Card, CardApi, Localized } from './Types';

export interface Upgrade extends Pick<Card, 'onAcquire' | 'createHooks'> {
  description: Localized;
}

const score = (mult: number) => (api: CardApi): void => { api.stats.scoreMult *= mult; };
const slow = (mult: number) => (api: CardApi): void => { api.stats.speedMult *= mult; };
const waveShield: Pick<Upgrade, 'createHooks'> = {
  createHooks: () => ({ onWaveStart: (_ctx, api) => api.addShield(1) }),
};
const waveHeal: Pick<Upgrade, 'createHooks'> = {
  createHooks: () => ({ onWaveStart: (_ctx, api) => api.heal(1) }),
};
const flawless = (mult: number): Pick<Upgrade, 'createHooks'> => ({
  createHooks: () => ({ onWordComplete: (ctx) => { if (ctx.flawless) ctx.score *= mult; } }),
});
const fast = (mult: number): Pick<Upgrade, 'createHooks'> => ({
  createHooks: () => ({ onWordComplete: (ctx) => { if (ctx.fast) ctx.score *= mult; } }),
});
const push = (distance: number): Pick<Upgrade, 'createHooks'> => ({
  createHooks: () => ({ onWordComplete: (_ctx, api) => api.pushBack(distance) }),
});

export const UPGRADES: Readonly<Record<string, Upgrade>> = {
  armor: { description: { tr: '+1 azami can daha.', en: '+1 more max health.' }, onAcquire: (api) => { api.changeMaxHp(1); api.heal(1); } },
  slow: { description: { tr: 'Ek %6 yavaşlatma.', en: 'Another 6% slow.' }, onAcquire: slow(0.94) },
  nanobot: { description: { tr: 'Savaş başında 1 kalkan.', en: '1 shield at fight start.' }, ...waveShield },
  amplifier: { description: { tr: 'Ek %15 skor.', en: '15% more score.' }, onAcquire: score(1.15) },
  headstart: { description: { tr: 'Hızlı kelimeler +%15 skor.', en: 'Fast words: +15% score.' }, ...fast(1.15) },
  shield: { description: { tr: 'Savaş başında 1 can.', en: 'Heal 1 at fight start.' }, ...waveHeal },
  buffer: { description: { tr: 'Hatasız kelimeler +%15 skor.', en: 'Flawless words: +15% score.' }, ...flawless(1.15) },
  chain: { description: { tr: 'Her kelime diğerlerini az iter.', en: 'Words push others slightly.' }, ...push(6) },
  chrono: { description: { tr: 'Kombo her 30 katında 2 sn donma.', en: 'Every 30 combo: freeze 2 s.' }, createHooks: () => ({ onKeyHit: ({ combo }, api) => { if (combo % 30 === 0) api.freeze(2); } }) },
  repulse: { description: { tr: 'İtme gücü artar.', en: 'Stronger push.' }, ...push(8) },
  overclock: { description: { tr: 'Riskin yarısı geri alınır: %10 yavaşlatma.', en: 'Eases the risk: 10% slow.' }, onAcquire: slow(0.9) },
  glass: { description: { tr: '+1 azami can.', en: '+1 max health.' }, onAcquire: (api) => { api.changeMaxHp(1); api.heal(1); } },
  blood: { description: { tr: 'Savaş başında 1 kalkan.', en: '1 shield at fight start.' }, ...waveShield },
  fog: { description: { tr: 'Ek %25 skor.', en: '25% more score.' }, onAcquire: score(1.25) },
  sprint: { description: { tr: 'Hızlı kelimeler ek +%15 skor.', en: 'Fast words: +15% more.' }, ...fast(1.15) },
  tailwind: { description: { tr: 'Her kelime diğerlerini az iter.', en: 'Words push others slightly.' }, ...push(6) },
  precision: { description: { tr: 'Hatasız kelimeler ek +%15 skor.', en: 'Flawless words: +15% more.' }, ...flawless(1.15) },
  seal: { description: { tr: 'Savaş başında 1 kalkan.', en: '1 shield at fight start.' }, ...waveShield },
  metronome: { description: { tr: 'Kombo her 20 katında ek itme.', en: 'Every 20 combo: extra push.' }, createHooks: () => ({ onKeyHit: ({ combo }, api) => { if (combo % 20 === 0) api.pushBack(30); } }) },
  momentum: { description: { tr: 'Ek %15 skor.', en: '15% more score.' }, onAcquire: score(1.15) },
};
