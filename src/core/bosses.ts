// Boss türleri. Yeni boss = buraya kayıt + render/Boss.ts içinde çizimi; Act'i run/acts.ts seçer.
import type { Localized } from './Types';

export interface BossPhaseDef {
  /** Can oranı bunun altına düşünce evre başlar. */
  at: number;
  spawnEvery: number;
  maxWords: number;
  /** Bir seferde fırlatılan kelime sayısı. */
  volley: number;
  speed: number;
  /** Mühürlü (2 hasarlı) kelime sıklığı. */
  eliteEvery: number;
}

export interface BossDef {
  id: string;
  name: Localized;
  phases: readonly BossPhaseDef[];
  /**
   * Evre geçişinde yükselen koruma; kırılmadan can azalmaz. `charges` 2. ve 3. evre içindir.
   * 'armor': normal kelimeler kırar. 'ward': yalnızca uzun büyü sözleri gelir ve kırar.
   */
  guard?: { kind: 'armor' | 'ward'; charges: readonly [number, number] };
  /** Önceden haber verilen ok salvosu: `every` sn'de bir, `warn` sn uyarı, evreye göre ok sayısı. */
  barrage?: { every: number; warn: number; arrows: readonly [number, number, number] };
}

export const BOSSES = {
  // Ağır ve zırhlı: yavaş kelimeler, evre geçişlerinde zırh.
  commander: {
    id: 'commander',
    name: { tr: 'Demir Komutan', en: 'The Iron Commander' },
    phases: [
      { at: 1, spawnEvery: 2.3, maxWords: 3, volley: 1, speed: 0.82, eliteEvery: 5 },
      { at: 0.66, spawnEvery: 2, maxWords: 4, volley: 1, speed: 0.88, eliteEvery: 4 },
      { at: 0.33, spawnEvery: 1.8, maxWords: 4, volley: 1, speed: 0.95, eliteEvery: 4 },
    ],
    guard: { kind: 'armor', charges: [3, 4] },
  },
  // Hızlı: sık atış ve uyarılı ok salvoları.
  huntsman: {
    id: 'huntsman',
    name: { tr: 'Kızıl Avcı', en: 'The Crimson Huntsman' },
    phases: [
      { at: 1, spawnEvery: 1.9, maxWords: 3, volley: 1, speed: 0.95, eliteEvery: 6 },
      { at: 0.66, spawnEvery: 1.7, maxWords: 4, volley: 1, speed: 1, eliteEvery: 5 },
      { at: 0.33, spawnEvery: 1.5, maxWords: 4, volley: 1, speed: 1.05, eliteEvery: 5 },
    ],
    barrage: { every: 11, warn: 1.8, arrows: [2, 3, 3] },
  },
  // Büyücü: büyü kalkanı sırasında uzun büyü sözleri, son evrede çift atış.
  overlord: {
    id: 'overlord',
    name: { tr: 'Gizem Efendisi', en: 'The Arcane Overlord' },
    phases: [
      { at: 1, spawnEvery: 2.2, maxWords: 3, volley: 1, speed: 0.9, eliteEvery: 4 },
      { at: 0.66, spawnEvery: 1.9, maxWords: 4, volley: 1, speed: 0.98, eliteEvery: 4 },
      { at: 0.33, spawnEvery: 2.6, maxWords: 4, volley: 2, speed: 0.98, eliteEvery: 4 },
    ],
    guard: { kind: 'ward', charges: [3, 4] },
  },
} satisfies Record<string, BossDef>;

export type BossId = keyof typeof BOSSES;

/** Büyü kalkanı sürerken gelen sözler: uzunluk aralığı ve ekrandaki azami sayı. */
export const WARD_WORDS = { lengths: [8, 12], maxWords: 2, spawnEvery: 3, speed: 0.72 } as const;
/** Ok salvosundaki kelimeler kısadır ki salvo her zaman yetişilebilir olsun. */
export const ARROW_LENGTHS = [5, 6] as const;

/** Boss'un sahnede kapladığı sağ bölge (dünya pikseli). */
export const BOSS_ZONE = 220;
export const BOSS_INTRO_SECONDS = 2.8;
export const BOSS_DEATH_SECONDS = 2.2;
