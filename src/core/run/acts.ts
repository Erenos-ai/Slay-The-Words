// Act'lerin TEK tanım yeri. Güncel Act yalnızca motorun `stage` değerinden türetilir: `actForStage`.
// Yeni Act = buraya bir kayıt + config.ts FLOORS'a zorluk + (yeni görünümse) ThemeId çizimleri.
import type { BossId } from '../bosses.ts';
import type { ActTheme, Localized } from '../Types';

export interface Act {
  id: string;
  number: number;
  name: Localized;
  /** Haritanın alt, orta ve üst kısmının adları. */
  sections: readonly [Localized, Localized, Localized];
  bossId: BossId;
  theme: ActTheme;
}

export const ACTS: readonly Act[] = [
  {
    id: 'library', number: 1,
    name: { tr: 'Unutulmuş Kale', en: 'The Forgotten Fortress' },
    sections: [
      { tr: 'Yıkık Surlar', en: 'Broken Ramparts' },
      { tr: 'Mühürlü Arşiv', en: 'Sealed Archive' },
      { tr: 'Komutanın Burcu', en: "Commander's Keep" },
    ],
    bossId: 'commander',
    theme: {
      id: 'fortress',
      sky: ['#1c1410', '#120e0c'], threatSky: ['#2a0e10', '#160a0b'],
      glow: '140, 96, 48', threatGlow: '150, 32, 38',
      far: '#2a1f18', near: '#0e0a08',
      accent: '#c29a45', accentLight: '#f0d58a',
      tint: '#4a2018', panelTop: '#33241a', panelBottom: '#1d1510',
    },
  },
  {
    id: 'wilds', number: 2,
    name: { tr: 'Kızıl Yaban', en: 'The Crimson Wilds' },
    sections: [
      { tr: 'Sonbahar Patikası', en: 'Autumn Trail' },
      { tr: 'Avcı Kampları', en: "Hunters' Camps" },
      { tr: 'Kızıl Tepe', en: 'Crimson Ridge' },
    ],
    bossId: 'huntsman',
    theme: {
      id: 'wilds',
      sky: ['#4a1c12', '#14170e'], threatSky: ['#5c140f', '#190d09'],
      glow: '214, 120, 36', threatGlow: '196, 52, 28',
      far: '#33160f', near: '#0d1009',
      accent: '#d9822b', accentLight: '#ffc46b',
      tint: '#6a2a12', panelTop: '#33251a', panelBottom: '#171a10',
    },
  },
  {
    id: 'dominion', number: 3,
    name: { tr: 'Gizem Hükümranlığı', en: 'The Arcane Dominion' },
    sections: [
      { tr: 'Rün Basamakları', en: 'Runic Steps' },
      { tr: 'Süzülen Kalıntılar', en: 'Drifting Ruins' },
      { tr: 'Efendinin Kulesi', en: "Overlord's Spire" },
    ],
    bossId: 'overlord',
    theme: {
      id: 'dominion',
      sky: ['#191536', '#0b0c1a'], threatSky: ['#2c0f3c', '#0e0716'],
      glow: '104, 110, 214', threatGlow: '170, 60, 200',
      far: '#1d1a40', near: '#08081a',
      accent: '#8f8cf0', accentLight: '#bfe4ff',
      tint: '#2b2466', panelTop: '#27213f', panelBottom: '#121120',
    },
  },
];

/** Run'ın `stage` (1'den) değerine karşılık gelen Act. */
export function actForStage(stage: number): Act {
  const act = ACTS[Math.min(ACTS.length, Math.max(1, stage)) - 1];
  if (!act) throw new Error('Tanımlı bölüm yok');
  return act;
}

export const roman = (value: number): string => {
  const table: [number, string][] = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let rest = value;
  let result = '';
  for (const [amount, symbol] of table) {
    while (rest >= amount) {
      result += symbol;
      rest -= amount;
    }
  }
  return result;
};
