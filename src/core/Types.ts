// Tüm modüllerin paylaştığı tipler ve dünya ölçüleri.

export type Lang = 'tr' | 'en';
export type Localized = Readonly<Record<Lang, string>>;

/**
 * Mantıksal oyun alanı; Renderer bunu pencereye ölçekler.
 * Yükseklik sabittir, genişlik pencerenin en-boy oranına göre değişir.
 */
export const WORLD = {
  minWidth: 960,
  maxWidth: 1600,
  height: 720,
  /** Savunma hattı: kelime buraya ulaşırsa hasar verir. */
  defenseX: 140,
  /** Bir kelime hatta bu kadar yaklaşınca bariyer uyarır. */
  dangerRange: 220,
  laneTop: 124,
  laneGap: 56,
  laneCount: 10,
  /** Aynı şeritteki iki kart arasında kalması gereken boşluk. */
  wordGap: 44,
  /** Doğru harf başına geri itme. */
  knockback: 5,
  /** Sis kartında görünür kalan yol oranı. */
  fogStart: 0.65,
  fontSize: 23,
  charWidth: 14.6,
} as const;

export type GamePhase = 'menu' | 'map' | 'playing' | 'paused' | 'encounter' | 'gameOver' | 'victory';

export interface Word {
  id: number;
  text: string;
  /** Yazılmış harf sayısı. */
  typed: number;
  /** Kelimenin sol (savunma hattına bakan) kenarı. */
  x: number;
  /** Şeridin dikey merkezi. */
  y: number;
  lane: number;
  /** Sola doğru hız (px/sn, pozitif). */
  speed: number;
  isBoss: boolean;
  /** Kelimeyi taşıyan asker. */
  unit: UnitKind;
  /** Mühürlü / elit; boss kelimesinde 2 hasar, kaçarsa boss 2 can toplar. Boss'ta: mühürlü kelimesi: 2 hasar verir, kaçarsa boss 2 can toplar. */
  elite: boolean;
}

export type UnitKind = 'infantry' | 'fast' | 'armored' | 'elite' | 'herald';

export type ThemeId = 'fortress' | 'wilds' | 'dominion';

/** Bir Act'in görsel kimliği (sahne, parçacık, arayüz renkleri). */
export interface ActTheme {
  id: ThemeId;
  /** Gök: üst ve alt renk; boss savaşında `threatSky`. */
  sky: readonly [string, string];
  threatSky: readonly [string, string];
  /** Ortam ışığı, "r, g, b". */
  glow: string;
  threatGlow: string;
  /** Uzak ve yakın silüet renkleri. */
  far: string;
  near: string;
  accent: string;
  accentLight: string;
  /** Harita ve panel renkleri (CSS). */
  tint: string;
  panelTop: string;
  panelBottom: string;
}

export interface Boss {
  id: string;
  name: Localized;
  phase: number;
  /** Giriş animasyonunun ilerlemesi, 0..1. */
  entrance: number;
  /** Ölüm animasyonunun ilerlemesi, 0..1 (yaşarken 0). */
  death: number;
  hp: number;
  maxHp: number;
  weakLetters: string[];
  /** Kalan zırh / büyü kalkanı yükü; 0 ise koruma yok. */
  guard: number;
  maxGuard: number;
  guardKind: 'armor' | 'ward' | null;
  /** Ok salvosu hazırlığı 0..1 (hazırlık yokken 0) ve hedef şeritler. */
  windup: number;
  targetLanes: number[];
}

export interface RunStats {
  hp: number;
  maxHp: number;
  shield: number;
  speedMult: number;
  scoreMult: number;
  /** Sağ bölgedeki kelimeler gizlenir. */
  fogged: boolean;
}

export type Rarity = 'COMMON' | 'RARE' | 'CURSED';

export type CardType = 'offense' | 'defense' | 'utility';
/** Sinerji ekseni: aynı yapıdan farklı kartlar toplandıkça bonus açılır. */
export type Build = 'speed' | 'accuracy' | 'combo' | 'survival';
export type BuildCounts = Readonly<Record<Build, number>>;

export interface CardInfo {
  id: string;
  type: CardType;
  build: Build;
  name: Localized;
  description: Localized;
  rarity: Rarity;
  maxStacks: number;
}

/** Kartların oyuna dokunabildiği tek kapı. */
export interface CardApi {
  readonly stats: RunStats;
  readonly combo: number;
  heal(amount: number): void;
  hurt(amount: number): void;
  addShield(amount: number): void;
  changeMaxHp(delta: number): void;
  freeze(seconds: number): void;
  pushBack(distance: number): void;
  destroyMostDangerous(): void;
}

export interface HookContexts {
  onKeyHit: { char: string; combo: number };
  onKeyMiss: { char: string; preventComboReset: boolean };
  /** `score` hook'lar tarafından değiştirilebilir. */
  onWordComplete: { word: Word; score: number; flawless: boolean; fast: boolean };
  onWaveStart: { wave: number; isBoss: boolean };
  onWordSpawn: { word: Word };
  onTick: { dt: number };
}

export type HookName = keyof HookContexts;

export type CardHooks = {
  [K in HookName]?: (ctx: HookContexts[K], api: CardApi) => void;
};

export interface Card extends CardInfo {
  /** Kart alındığı anda bir kez çalışır. */
  onAcquire?: (api: CardApi) => void;
  /** Her kopya kendi sayaçlarıyla yeni hook seti üretir. */
  createHooks?: () => CardHooks;
}

export interface Synergy {
  build: Build;
  /** Gereken farklı kart sayısı. */
  need: number;
  description: Localized;
  onAcquire?: (api: CardApi) => void;
  createHooks?: () => CardHooks;
}

/** Destedeki tek bir kart kopyası. */
export interface DeckCard {
  id: string;
  upgraded: boolean;
}

export interface Relic {
  id: string;
  name: Localized;
  description: Localized;
  price: number;
  /** Savaş altınına eklenen oran. */
  goldBonus?: number;
  onAcquire?: (api: CardApi) => void;
  createHooks?: () => CardHooks;
}

/** Motorun kaydedilebilir run durumu. */
export interface StageTally {
  score: number;
  words: number;
  hits: number;
  misses: number;
  bestCombo: number;
}

export interface EngineSave {
  stage: number;
  tally: StageTally;
  hp: number;
  maxHpBonus: number;
  shield: number;
  deck: DeckCard[];
  relics: string[];
  score: number;
  combo: number;
  bestCombo: number;
  peakWpm: number;
  wordsTyped: number;
  hits: number;
  misses: number;
  bossesDefeated: number;
  letters: [string, LetterStats][];
  bigrams: [string, LetterStats][];
}

export type TextSize = 'small' | 'medium' | 'large';

export interface Settings {
  master: number;
  music: number;
  sfx: number;
  muted: boolean;
  lang: Lang;
  textSize: TextSize;
  screenShake: boolean;
  reducedMotion: boolean;
  /** Canvas çizim çözünürlüğü çarpanı. */
  renderScale: number;
}

export interface Statistics {
  runs: number;
  bestScore: number;
  bestStage: number;
  bestCombo: number;
  bestWpm: number;
  totalWords: number;
  totalHits: number;
  totalMisses: number;
  bossesDefeated: number;
}

export interface RunSummary {
  score: number;
  wave: number;
  bestCombo: number;
  peakWpm: number;
  words: number;
  hits: number;
  misses: number;
  bossesDefeated: number;
}

export interface LetterStats {
  errorCount: number;
  hitCount: number;
  avgLatencyMs: number;
  latencySamples: number;
}

export type GameEvent =
  | { type: 'keyHit'; wordId: number; x: number; y: number; combo: number }
  | { type: 'keyMiss'; wordId: number | null }
  | { type: 'wordComplete'; x: number; y: number; unitX: number; unit: UnitKind; isBoss: boolean; score: number; combo: number }
  | { type: 'damage'; shielded: boolean }
  | { type: 'waveStart'; stage: number; wave: number; waves: number; kind: 'normal' | 'elite' | 'boss' }
  | { type: 'bossIntro'; name: Localized; weakLetters: readonly string[] }
  | { type: 'bossPhase'; id: string; phase: number }
  | { type: 'bossAttack' }
  | { type: 'bossWindup' }
  | { type: 'bossGuard'; broken: boolean }
  | { type: 'actStart'; stage: number }
  | { type: 'combatWon' }
  | { type: 'bossDefeated'; score: number }
  | { type: 'synergy'; build: Build; need: number }
  | { type: 'gameOver' };

export interface OwnedCard {
  card: CardInfo;
  stacks: number;
  upgraded: number;
}

/** Renderer ve arayüzün gördüğü salt-okunur durum. */
export interface GameView {
  readonly phase: GamePhase;
  readonly worldWidth: number;
  readonly lang: Lang;
  /** Son 10 saniyeye göre dakikadaki kelime sayısı. */
  readonly wpm: number;
  readonly wave: number;
  /** Kaçıncı kat. */
  readonly stage: number;
  /** Bu savaşta kaçıncı dalga (1'den) ve toplam dalga. */
  readonly waveIndex: number;
  readonly waveCount: number;
  /** Savaş ekranı açık (duraklatılmış olsa da). */
  readonly inCombat: boolean;
  readonly relics: readonly Relic[];
  readonly score: number;
  readonly combo: number;
  readonly bestCombo: number;
  readonly stats: Readonly<RunStats>;
  readonly words: readonly Readonly<Word>[];
  readonly targetId: number | null;
  readonly boss: Readonly<Boss> | null;
  readonly frozenFor: number;
  readonly owned: readonly Readonly<OwnedCard>[];
  readonly accuracy: number;
  readonly textScale: number;
  readonly builds: BuildCounts;
  readonly wordsTyped: number;
  readonly peakWpm: number;
}
