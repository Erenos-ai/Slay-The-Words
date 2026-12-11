// Haritanın ve run dengesinin TEK ayar noktası.

export const MAP_CONFIG = {
  /** Boss ve başlangıç hariç kat sayısı. */
  floors: 13,
  minNodes: 2,
  maxNodes: 4,
  /** Bir bağlantının çatallanmadan yan düğüme ilerleme eğilimi (0..1). */
  straightBias: 0.62,
  /** Rastgele düğüm ağırlıkları. */
  weights: { combat: 50, event: 22, elite: 13, rest: 9, shop: 8 },
  /** Bu kattan önce ilgili tür çıkmaz. */
  minFloor: { elite: 4, rest: 5, shop: 3, event: 2 },
  /** Hazine yalnızca bu katlardan birinde, tek düğüm olarak bulunur. */
  treasureFloors: [6, 8] as const,
  /** Her haritada en az bu kadar bulunur. */
  guaranteed: { shop: 2, elite: 2, event: 3 },
};

/** Her kayıt bir KAT: kendi haritası ve boss'u olur. Kayıt eklemek kat sayısını artırır. */
export const FLOORS = [
  { lengths: [15, 40, 30, 15], speed: 1, extraWords: 0, spawn: 1, bossHp: 24, bossExtra: 0 },
  { lengths: [8, 34, 38, 20], speed: 1.1, extraWords: 2, spawn: 0.9, bossHp: 32, bossExtra: 1 },
  { lengths: [4, 24, 42, 30], speed: 1.2, extraWords: 4, spawn: 0.82, bossHp: 40, bossExtra: 2 },
] as const;

export const floorConfig = (floor: number): (typeof FLOORS)[number] =>
  FLOORS[Math.min(FLOORS.length, Math.max(1, floor)) - 1] ?? FLOORS[0];

/** Kelime uzunluğu kovaları; `lengths` oranları bu sırayladır. */
export const LENGTH_BUCKETS = [[2, 3], [4, 5], [6, 7], [8, 12]] as const;

export const WAVES = {
  /** Savaş türüne göre dalga başına kelime payı; dizi uzunluğu = dalga sayısı. */
  shares: { normal: [0.45, 0.55], elite: [0.42, 0.58], boss: [0.28, 0.33, 0.39] },
  /** Her sonraki dalgada: hız artışı, kısa -> uzun kayan oran (puan), doğma aralığı kısalması. */
  speedStep: 0.05,
  lengthStep: 3,
  spawnStep: 0.06,
};

/** Boss kelimeleri hiçbir koşulda bundan kısa olmaz. */
export const BOSS_MIN_LENGTH = 5;

export const BALANCE = {
  startHp: 6,
  startGold: 60,
  /** Kat -> zorluk seviyesi. */
  level: (floor: number): number => 1 + Math.floor((floor - 1) * 0.65),
  words: { normal: (level: number) => 5 + level, elite: (level: number) => 7 + level, boss: () => 20 },
  eliteLevelBonus: 2,
  /** Boss düğümünde normal dalgaların zorluk seviyesi. */
  bossLevel: 8,
  floorReward: { gold: 60, cards: 3 },
  gold: {
    normal: [18, 28] as [number, number], elite: [40, 55] as [number, number], treasure: [45, 70] as [number, number],
  },
  restHeal: 0.4,
  shop: {
    cards: 3,
    relics: 2,
    price: { COMMON: 50, RARE: 80, CURSED: 60 },
    heal: { price: 40, amount: 2 },
    remove: 60,
    upgrade: 75,
  },
};
