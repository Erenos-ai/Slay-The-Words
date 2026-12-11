// Relicler: desteye girmeyen kalıcı eşyalar; kartlarla aynı ModifierBus hook'larını kullanır.
import type { Relic } from './Types';

export const RELICS: readonly Relic[] = [
  {
    id: 'inkwell', price: 120,
    name: { tr: 'Derin Hokka', en: 'Deep Inkwell' },
    description: { tr: 'Tüm skorlar %15 artar.', en: 'All score +15%.' },
    onAcquire: (api) => { api.stats.scoreMult *= 1.15; },
  },
  {
    id: 'hourglass', price: 140,
    name: { tr: 'Çatlak Kum Saati', en: 'Cracked Hourglass' },
    description: { tr: 'Her savaşın ilk 2 saniyesinde kelimeler donar.', en: 'Words freeze for the first 2 s of a fight.' },
    createHooks: () => ({ onWaveStart: (_ctx, api) => api.freeze(2.6) }),
  },
  {
    id: 'bookmark', price: 150,
    name: { tr: 'Kızıl Ayraç', en: 'Crimson Bookmark' },
    description: { tr: '+2 azami can.', en: '+2 max health.' },
    onAcquire: (api) => { api.changeMaxHp(2); api.heal(2); },
  },
  {
    id: 'coin', price: 110, goldBonus: 0.3,
    name: { tr: 'Katibin Sikkesi', en: "Scribe's Coin" },
    description: { tr: 'Savaşlardan %30 fazla altın.', en: '30% more gold from fights.' },
  },
  {
    id: 'candle', price: 130,
    name: { tr: 'Sönmeyen Mum', en: 'Everburning Candle' },
    description: { tr: 'Her savaş başında 1 kalkan.', en: '1 shield at the start of each fight.' },
    createHooks: () => ({ onWaveStart: (_ctx, api) => api.addShield(1) }),
  },
  {
    id: 'sand', price: 125,
    name: { tr: 'Kurutma Kumu', en: 'Blotting Sand' },
    description: { tr: 'Kelimeler %7 yavaşlar.', en: 'Words are 7% slower.' },
    onAcquire: (api) => { api.stats.speedMult *= 0.93; },
  },
  {
    id: 'quill', price: 135,
    name: { tr: 'Simurg Tüyü', en: 'Phoenix Quill' },
    description: { tr: 'Her 15 kelimede 1 can yenilenir.', en: 'Heal 1 every 15 words.' },
    createHooks: () => {
      let done = 0;
      return { onWordComplete: (_ctx, api) => { if (++done % 15 === 0) api.heal(1); } };
    },
  },
  {
    id: 'bell', price: 115,
    name: { tr: 'Sessizlik Çanı', en: 'Bell of Silence' },
    description: { tr: 'Her savaşın ilk hatası komboyu bozmaz.', en: 'The first mistake of each fight keeps your combo.' },
    createHooks: () => {
      let ready = true;
      return {
        onWaveStart: () => { ready = true; },
        onKeyMiss: (ctx) => { if (ready && !ctx.preventComboReset) { ready = false; ctx.preventComboReset = true; } },
      };
    },
  },
];
