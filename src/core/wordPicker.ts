// Kelime seçimi: uzunluk dağılımı ve tekrar engeli. Motor durumunu bilmez.
import { BOSS_MIN_LENGTH, floorConfig, LENGTH_BUCKETS, WAVES } from './map/config.ts';

export interface PickState {
  /** Bu karşılaşmada daha önce çıkanlar. */
  used: ReadonlySet<string>;
  /** Şu an ekranda olanlar. */
  onScreen: readonly string[];
}

/** Tekrarsız ve mümkünse farklı baş harfli adaylar; havuz tükenirse kurallar sırayla gevşer. */
export function freshWords(pool: readonly string[], state: PickState): readonly string[] {
  const shown = new Set(state.onScreen);
  const initials = new Set(state.onScreen.map((w) => w[0]));
  const offScreen = pool.filter((w) => !shown.has(w));
  const unused = offScreen.filter((w) => !state.used.has(w));
  const distinct = unused.filter((w) => !initials.has(w[0]));
  return distinct.length ? distinct : unused.length ? unused : offScreen.length ? offScreen : pool;
}

/** Kat ve dalgaya göre kova oranları; sonraki dalgalarda kısalardan uzunlara kayar. */
export function lengthWeights(floor: number, wave: number, longBonus = 0): number[] {
  const [short, mid, long, huge] = floorConfig(floor).lengths;
  const shift = (wave - 1) * WAVES.lengthStep + longBonus;
  const fromShort = Math.min(shift, short);
  const fromMid = Math.min(shift, mid);
  return [short - fromShort, mid - fromMid, long + fromShort, huge + fromMid];
}

export function pickEnemyWord(
  words: readonly string[], floor: number, wave: number, state: PickState,
  longBonus = 0, rng: () => number = Math.random,
): string {
  const weights = lengthWeights(floor, wave, longBonus);
  let roll = rng() * weights.reduce((sum, w) => sum + w, 0);
  const index = Math.max(0, weights.findIndex((w) => (roll -= w) < 0));
  const [min, max] = LENGTH_BUCKETS[index] ?? LENGTH_BUCKETS[1];
  const bucket = words.filter((w) => w.length >= min && w.length <= max);
  return randomOf(freshWords(bucket.length ? bucket : words, state), rng);
}

/** Boss evresine ve kata göre uzunluk aralığı. */
export function bossLengths(floor: number, phase: number): [number, number] {
  const extra = floorConfig(floor).bossExtra;
  const min = BOSS_MIN_LENGTH + Math.min(2, Math.floor((phase - 1 + extra) / 2));
  const max = Math.min(12, 7 + phase + extra);
  return [min, max];
}

/** Rastgele bir uzunluk seçer, o uzunlukta `score`'u en yüksek adaylardan birini döndürür. */
export function pickBossWord(
  words: readonly string[], floor: number, phase: number, state: PickState,
  score: (word: string) => number, lastLength = 0, rng: () => number = Math.random,
  range: readonly [number, number] = bossLengths(floor, phase),
): string {
  const [min, max] = range;
  const pool = words.filter((w) => w.length >= min && w.length <= max);
  const long = words.filter((w) => w.length >= BOSS_MIN_LENGTH);
  const fresh = freshWords(pool.length ? pool : long, state);
  const lengths = [...new Set(fresh.map((w) => w.length))];
  const varied = lengths.filter((n) => n !== lastLength);
  const length = randomOf(varied.length ? varied : lengths, rng);
  const best = fresh.filter((w) => w.length === length)
    .map((word) => ({ word, value: score(word) + rng() * 0.15 }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);
  return randomOf(best, rng).word;
}

function randomOf<T>(items: readonly T[], rng: () => number): T {
  const item = items[Math.floor(rng() * items.length)];
  if (item === undefined) throw new Error('Boş listeden seçim yapılamaz');
  return item;
}
