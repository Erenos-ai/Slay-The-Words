import type { LetterStats } from './Types';

const MAX_LATENCY_MS = 2000;

export class WeaknessTracker {
  private letters = new Map<string, LetterStats>();
  private bigrams = new Map<string, LetterStats>();
  private latencySum = 0;
  private latencyCount = 0;

  reset(): void {
    this.letters.clear();
    this.bigrams.clear();
    this.latencySum = 0;
    this.latencyCount = 0;
  }

  export(): { letters: [string, LetterStats][]; bigrams: [string, LetterStats][] } {
    const copy = (map: Map<string, LetterStats>): [string, LetterStats][] =>
      [...map].map(([key, stats]) => [key, { ...stats }]);
    return { letters: copy(this.letters), bigrams: copy(this.bigrams) };
  }

  import(data: { letters: [string, LetterStats][]; bigrams: [string, LetterStats][] }): void {
    this.reset();
    this.letters = new Map(data.letters.map(([key, stats]) => [key, { ...stats }]));
    this.bigrams = new Map(data.bigrams.map(([key, stats]) => [key, { ...stats }]));
    for (const stats of this.letters.values()) {
      this.latencySum += stats.avgLatencyMs * stats.latencySamples;
      this.latencyCount += stats.latencySamples;
    }
  }

  recordHit(char: string, previous: string | null, latencyMs: number | null): void {
    const latency = latencyMs === null ? null : Math.min(latencyMs, MAX_LATENCY_MS);
    const targets = [this.entry(this.letters, char)];
    if (previous) targets.push(this.entry(this.bigrams, previous + char));
    for (const stats of targets) {
      stats.hitCount++;
      if (latency !== null) {
        stats.latencySamples++;
        stats.avgLatencyMs += (latency - stats.avgLatencyMs) / stats.latencySamples;
      }
    }
    if (latency !== null) {
      this.latencySum += latency;
      this.latencyCount++;
    }
  }

  /** `expected`: oyuncunun yazması gerekirken kaçırdığı harf. */
  recordError(expected: string, previous: string | null): void {
    this.entry(this.letters, expected).errorCount++;
    if (previous) this.entry(this.bigrams, previous + expected).errorCount++;
  }

  getLetterStats(char: string): Readonly<LetterStats> | undefined {
    return this.letters.get(char);
  }

  /** 0 (güçlü) .. 1 (zayıf). Hata oranı ağırlıklı, yavaşlık ikincil. */
  getWeaknessScore(char: string): number {
    return this.score(this.letters.get(char));
  }

  getBigramScore(pair: string): number {
    return this.score(this.bigrams.get(pair));
  }

  /** `fallback`: veri yetersizken listeyi tamamlayan zor harfler. */
  getWeakestLetters(count: number, fallback: readonly string[]): string[] {
    const ranked = [...this.letters.keys()]
      .map((char) => ({ char, score: this.getWeaknessScore(char) }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((item) => item.char);
    for (const char of fallback) {
      if (ranked.length < count && !ranked.includes(char)) ranked.push(char);
    }
    return ranked.slice(0, count);
  }

  private score(stats: LetterStats | undefined): number {
    if (!stats) return 0;
    const attempts = stats.hitCount + stats.errorCount;
    if (attempts === 0) return 0;
    // Payda düzeltmesi: tek denemelik harfler listenin başına fırlamasın.
    const errorRate = stats.errorCount / (attempts + 3);
    const average = this.latencyCount ? this.latencySum / this.latencyCount : 0;
    const confidence = Math.min(1, stats.latencySamples / 3);
    const slowness = average
      ? Math.min(1, Math.max(0, stats.avgLatencyMs / average - 1)) * confidence
      : 0;
    return errorRate * 0.7 + slowness * 0.3;
  }

  private entry(map: Map<string, LetterStats>, key: string): LetterStats {
    let stats = map.get(key);
    if (!stats) {
      stats = { errorCount: 0, hitCount: 0, avgLatencyMs: 0, latencySamples: 0 };
      map.set(key, stats);
    }
    return stats;
  }
}
