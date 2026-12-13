import { detectLang } from './turkish.ts';
import type { RunSummary, Settings, Statistics } from './Types';

const SETTINGS_KEY = 'slay-the-words:settings';
const STATS_KEY = 'slay-the-words:stats';

const DEFAULT_SETTINGS: Settings = {
  master: 0.8, music: 0.5, sfx: 0.8, muted: false, lang: 'en', textSize: 'medium',
  screenShake: true, reducedMotion: false, renderScale: 1,
};

const EMPTY_STATS: Statistics = {
  runs: 0, bestScore: 0, bestStage: 0, bestCombo: 0, bestWpm: 0,
  totalWords: 0, totalHits: 0, totalMisses: 0, bossesDefeated: 0,
};

/** Kayıttaki alanlardan yalnızca varsayılanla aynı türde olanları alır; bozuk veri oyunu düşürmez. */
function load<T extends object>(key: string, defaults: T): T {
  const result: Record<string, unknown> = { ...(defaults as Record<string, unknown>) };
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '{}');
    if (saved && typeof saved === 'object') {
      for (const [name, value] of Object.entries(saved)) {
        if (name in result && typeof value === typeof result[name]) result[name] = value;
      }
    }
  } catch {
    // Okunamayan kayıt: varsayılanlarla devam.
  }
  return result as T;
}

function save(key: string, value: object): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Depolama kapalıysa oyun kayıtsız çalışır.
  }
}

export function loadSettings(): Settings {
  const defaults = { ...DEFAULT_SETTINGS };
  // Önceki sürümün ayrı anahtarları.
  const oldLang = localStorage.getItem('slay-the-words:lang');
  defaults.lang = oldLang === 'tr' || oldLang === 'en' ? oldLang : detectLang(navigator.language);
  if (localStorage.getItem('slay-the-words:muted') === '1') defaults.muted = true;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) defaults.reducedMotion = true;
  return load(SETTINGS_KEY, defaults);
}

export const saveSettings = (settings: Settings): void => save(SETTINGS_KEY, settings);

export const loadStats = (): Statistics => load(STATS_KEY, EMPTY_STATS);

export function recordRun(run: RunSummary): { stats: Statistics; newBest: boolean } {
  const stats = loadStats();
  const newBest = run.score > stats.bestScore;
  stats.runs++;
  stats.bestScore = Math.max(stats.bestScore, run.score);
  stats.bestStage = Math.max(stats.bestStage, run.wave);
  stats.bestCombo = Math.max(stats.bestCombo, run.bestCombo);
  stats.bestWpm = Math.max(stats.bestWpm, run.peakWpm);
  stats.totalWords += run.words;
  stats.totalHits += run.hits;
  stats.totalMisses += run.misses;
  stats.bossesDefeated += run.bossesDefeated;
  save(STATS_KEY, stats);
  return { stats, newBest };
}
