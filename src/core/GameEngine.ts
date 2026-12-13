import {
  ARROW_LENGTHS, BOSSES, BOSS_DEATH_SECONDS, BOSS_INTRO_SECONDS, BOSS_ZONE, WARD_WORDS, type BossDef,
} from './bosses';
import { CARDS } from './Cards';
import { BALANCE, floorConfig, WAVES } from './map/config';
import type { CombatSpec } from './map/types';
import { ModifierBus } from './ModifierBus';
import { RELICS } from './Relics';
import { countBuilds, FAST_SECONDS_PER_LETTER, SYNERGIES } from './Synergies';
import { UPGRADES } from './Upgrades';
import {
  WORLD,
  type Boss, type BuildCounts, type Card, type CardApi, type DeckCard, type EngineSave, type GameEvent, type GamePhase,
  type GameView, type Lang, type OwnedCard, type Relic, type RunStats, type RunSummary, type StageTally, type UnitKind,
  type Word,
} from './Types';
import { WeaknessTracker } from './WeaknessTracker';
import { WORDS } from './WordBank';
import { pickBossWord, pickEnemyWord, type PickState } from './wordPicker';

const WPM_WINDOW = 10;
const HARD_LETTERS: Record<Lang, readonly string[]> = { tr: ['ğ', 'ş', 'j'], en: ['q', 'z', 'x'] };
const WAVE_CLEAR_DELAY = 1;
/** Askerin kelime kartının arkasında kapladığı yer. */
const UNIT_SPACE = 52;

const freshTally = (): StageTally => ({ score: 0, words: 0, hits: 0, misses: 0, bestCombo: 0 });

const BASE_HP = BALANCE.startHp;

const freshStats = (): RunStats => ({
  hp: BASE_HP, maxHp: BASE_HP, shield: 0, speedMult: 1, scoreMult: 1, fogged: false,
});

export class GameEngine implements GameView, CardApi {
  phase: GamePhase = 'menu';
  wave = 0;
  score = 0;
  combo = 0;
  bestCombo = 0;
  stats = freshStats();
  worldWidth: number = WORLD.minWidth;
  words: Word[] = [];
  targetId: number | null = null;
  boss: Boss | null = null;
  frozenFor = 0;
  lang: Lang = 'en';
  stage = 1;
  floor = 0;
  waveIndex = 0;
  /** Kat başındaki toplamlar; kat özeti farktan hesaplanır. */
  private tallyStart: StageTally = freshTally();
  private used = new Set<string>();
  private lastBossLength = 0;
  private bossDef: BossDef | null = null;
  private introTimer = 0;
  private deathTimer = 0;
  deck: DeckCard[] = [];
  relics: Relic[] = [];
  /** Olaylardan gelen azami can değişimi (kartlardan bağımsız). */
  maxHpBonus = 0;
  private spec: CombatSpec | null = null;
  private pausedFrom: GamePhase = 'playing';
  private bossMisses = 0;
  private barrageTimer = 0;
  textScale = 1;
  wordsTyped = 0;
  peakWpm = 0;
  readonly tracker = new WeaknessTracker();

  private readonly bus = new ModifierBus();
  private events: GameEvent[] = [];
  private nextId = 1;
  private clock = 0;
  private lastHitAt = 0;
  private toSpawn = 0;
  private spawnTimer = 0;
  private clearTimer = 0;
  private hits = 0;
  private misses = 0;
  private hitTimes: number[] = [];
  private waveStartedAt = 0;
  private bossesDefeated = 0;
  private wordStartedAt = new Map<number, number>();
  private flawed = new Set<number>();
  private activeSynergies = new Set<string>();

  get accuracy(): number {
    const total = this.hits + this.misses;
    return total ? this.hits / total : 1;
  }

  get wpm(): number {
    const since = Math.max(this.waveStartedAt, this.clock - WPM_WINDOW);
    const recent = this.hitTimes.filter((t) => t >= since).length;
    // İlk saniyelerde birkaç tuş uçuk bir değer üretmesin diye taban süre 3 sn.
    return Math.round((recent / 5) * (60 / Math.max(3, this.clock - since)));
  }

  get owned(): OwnedCard[] {
    const result = new Map<string, OwnedCard>();
    for (const entry of this.deck) {
      const card = findCard(entry.id);
      const existing = result.get(entry.id) ?? { card, stacks: 0, upgraded: 0 };
      existing.stacks++;
      if (entry.upgraded) existing.upgraded++;
      result.set(entry.id, existing);
    }
    return [...result.values()];
  }

  get waveCount(): number {
    return this.spec?.waves.length ?? 0;
  }

  /** Bu katta kazanılanlar. */
  get stageResult(): { score: number; words: number; bestCombo: number; accuracy: number } {
    const hits = this.hits - this.tallyStart.hits;
    const total = hits + this.misses - this.tallyStart.misses;
    return {
      score: this.score - this.tallyStart.score, words: this.wordsTyped - this.tallyStart.words,
      bestCombo: this.tallyStart.bestCombo, accuracy: total ? hits / total : 1,
    };
  }

  /** Sonraki kat: can, deste ve skor korunur. */
  nextStage(): void {
    this.stage++;
    this.floor = 0;
    this.tallyStart = { score: this.score, words: this.wordsTyped, hits: this.hits, misses: this.misses, bestCombo: 0 };
    this.events.push({ type: 'actStart', stage: this.stage });
  }

  get inCombat(): boolean {
    return this.phase === 'playing' || (this.phase === 'paused' && this.pausedFrom === 'playing');
  }

  get builds(): BuildCounts {
    return countBuilds(this.owned);
  }

  summary(): RunSummary {
    return {
      score: this.score, wave: this.stage, bestCombo: this.bestCombo, peakWpm: this.peakWpm,
      words: this.wordsTyped, hits: this.hits, misses: this.misses, bossesDefeated: this.bossesDefeated,
    };
  }

  /** Oyunu bırakıp ana menüye döner. */
  toMenu(): void {
    this.phase = 'menu';
    this.clearBoard();
  }

  drainEvents(): GameEvent[] {
    return this.events.splice(0);
  }

  // ---- Run ----

  newRun(): void {
    this.floor = this.wave = this.score = this.combo = this.bestCombo = 0;
    this.stage = 1;
    this.tallyStart = freshTally();
    this.hits = this.misses = this.clock = 0;
    this.wordsTyped = this.peakWpm = this.bossesDefeated = 0;
    this.stats = freshStats();
    this.deck = [];
    this.relics = [];
    this.maxHpBonus = 0;
    this.hitTimes = [];
    this.events = [];
    this.bus.clear();
    this.activeSynergies.clear();
    this.tracker.reset();
    this.clearBoard();
  }

  snapshot(): EngineSave {
    return {
      stage: this.stage, tally: { ...this.tallyStart },
      hp: this.stats.hp, maxHpBonus: this.maxHpBonus, shield: this.stats.shield,
      deck: this.deck.map((c) => ({ ...c })), relics: this.relics.map((r) => r.id),
      score: this.score, combo: this.combo, bestCombo: this.bestCombo, peakWpm: this.peakWpm,
      wordsTyped: this.wordsTyped, hits: this.hits, misses: this.misses,
      bossesDefeated: this.bossesDefeated, ...this.tracker.export(),
    };
  }

  restore(save: EngineSave): void {
    this.newRun();
    this.stage = save.stage;
    this.tallyStart = { ...save.tally };
    this.score = save.score;
    this.combo = save.combo;
    this.bestCombo = save.bestCombo;
    this.peakWpm = save.peakWpm;
    this.wordsTyped = save.wordsTyped;
    this.hits = save.hits;
    this.misses = save.misses;
    this.bossesDefeated = save.bossesDefeated;
    this.maxHpBonus = save.maxHpBonus;
    this.deck = save.deck.filter((c) => CARDS.some((card) => card.id === c.id)).map((c) => ({ ...c }));
    this.relics = RELICS.filter((r) => save.relics.includes(r.id));
    this.tracker.import(save);
    this.rebuild(save.hp, save.shield);
  }

  addCard(id: string): void {
    const entry: DeckCard = { id, upgraded: false };
    this.deck.push(entry);
    this.apply(findCard(id));
    this.activateSynergies();
  }

  removeCard(index: number): void {
    if (!this.deck[index]) return;
    this.deck.splice(index, 1);
    this.rebuild(this.stats.hp, this.stats.shield);
  }

  upgradeCard(index: number): void {
    const entry = this.deck[index];
    if (!entry || entry.upgraded) return;
    entry.upgraded = true;
    this.apply(UPGRADES[entry.id]);
  }

  addRelic(id: string): void {
    const relic = RELICS.find((r) => r.id === id);
    if (!relic || this.relics.includes(relic)) return;
    this.relics.push(relic);
    this.apply(relic);
  }

  addMaxHp(delta: number): void {
    this.maxHpBonus += delta;
    this.changeMaxHp(delta);
    if (delta > 0) this.heal(delta);
  }

  private apply(source: Pick<Card, 'onAcquire' | 'createHooks'> | undefined): void {
    source?.onAcquire?.(this);
    if (source?.createHooks) this.bus.subscribe(source.createHooks());
  }

  /** Statları ve hook'ları desteden baştan kurar (kart çıkarma ve kayıt yükleme). */
  private rebuild(hp: number, shield: number): void {
    const pending = this.events.length;
    this.stats = freshStats();
    this.stats.maxHp = Math.max(1, this.stats.maxHp + this.maxHpBonus);
    this.stats.hp = this.stats.maxHp;
    this.bus.clear();
    this.activeSynergies.clear();
    for (const relic of this.relics) this.apply(relic);
    for (const entry of this.deck) {
      this.apply(findCard(entry.id));
      if (entry.upgraded) this.apply(UPGRADES[entry.id]);
    }
    this.activateSynergies();
    this.events.length = pending;
    this.stats.hp = Math.min(Math.max(1, hp), this.stats.maxHp);
    this.stats.shield = shield;
  }

  /** Pencere değişince kelimelerin hatta varış süresi korunur. */
  setWorldWidth(width: number): void {
    if (width === this.worldWidth) return;
    const ratio = (width - WORLD.defenseX) / (this.worldWidth - WORLD.defenseX);
    for (const word of this.words) {
      word.x = WORLD.defenseX + (word.x - WORLD.defenseX) * ratio;
      word.speed *= ratio;
    }
    this.worldWidth = width;
  }

  pause(): void {
    if (!['playing', 'map', 'encounter'].includes(this.phase)) return;
    this.pausedFrom = this.phase;
    this.phase = 'paused';
  }

  togglePause(): void {
    if (this.phase === 'paused') this.phase = this.pausedFrom;
    else this.pause();
  }

  private activateSynergies(): void {
    const counts = this.builds;
    for (const synergy of SYNERGIES) {
      const key = `${synergy.build}:${synergy.need}`;
      if (counts[synergy.build] < synergy.need || this.activeSynergies.has(key)) continue;
      this.activeSynergies.add(key);
      synergy.onAcquire?.(this);
      if (synergy.createHooks) this.bus.subscribe(synergy.createHooks());
      this.events.push({ type: 'synergy', build: synergy.build, need: synergy.need });
    }
  }

  // ---- Girdi ----

  /** `char` tr-TR kurallarıyla küçültülmüş tek bir harf olmalıdır. */
  typeLetter(char: string): void {
    if (this.phase !== 'playing') return;
    let word = this.target();
    if (!word) {
      word = this.words
        .filter((w) => w.text[w.typed] === char)
        .sort((a, b) => a.x - b.x)[0];
      if (!word) return this.miss(char, null);
      this.targetId = word.id;
      this.lastHitAt = -1;
    }
    if (word.text[word.typed] !== char) return this.miss(char, word);

    const latency = this.lastHitAt < 0 ? null : (this.clock - this.lastHitAt) * 1000;
    this.lastHitAt = this.clock;
    this.tracker.recordHit(char, word.text[word.typed - 1] ?? null, latency);
    if (!this.wordStartedAt.has(word.id)) this.wordStartedAt.set(word.id, this.clock);
    word.typed++;
    this.nudge(word, WORLD.knockback);
    this.hits++;
    this.hitTimes = [...this.hitTimes.slice(-199), this.clock];
    this.combo++;
    this.tallyStart.bestCombo = Math.max(this.tallyStart.bestCombo, this.combo);
    this.peakWpm = Math.max(this.peakWpm, this.wpm);
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.events.push({
      type: 'keyHit', combo: this.combo, wordId: word.id,
      x: word.x + (word.typed - 0.5) * WORLD.charWidth * this.textScale, y: word.y,
    });
    this.bus.emit('onKeyHit', { char, combo: this.combo }, this);
    if (word.typed >= word.text.length) this.completeWord(word);
  }

  breakLock(): void {
    const word = this.target();
    if (word) {
      word.typed = 0;
      this.wordStartedAt.delete(word.id);
    }
    this.targetId = null;
  }

  // ---- Döngü ----

  update(dt: number): void {
    if (this.phase !== 'playing') return;
    this.clock += dt;
    this.bus.emit('onTick', { dt }, this);

    const boss = this.boss;
    if (boss && boss.hp <= 0) return this.animateDeath(boss, dt);
    if (boss && this.introTimer > 0) {
      this.introTimer = Math.max(0, this.introTimer - dt);
      boss.entrance = 1 - this.introTimer / BOSS_INTRO_SECONDS;
      return;
    }

    if (this.frozenFor > 0) this.frozenFor = Math.max(0, this.frozenFor - dt);
    else this.moveWords(dt);
    if (this.isOver()) return;

    this.spawnTimer -= dt;
    if (boss) return this.updateBoss(boss, dt);
    if (this.toSpawn > 0 && (this.spawnTimer <= 0 || this.words.length === 0)) this.spawnWord();

    if (this.toSpawn > 0 || this.words.length > 0) return;
    this.clearTimer += dt;
    if (this.clearTimer >= WAVE_CLEAR_DELAY) this.endWave();
  }

  private updateBoss(boss: Boss, dt: number): void {
    const def = this.bossDef;
    const phase = def?.phases[boss.phase - 1];
    if (!def || !phase) return;
    // Salvo hazırlanırken normal atış durur: uyarı okunaklı, hedef şeritler boş kalsın.
    if (this.frozenFor <= 0) this.updateBarrage(boss, def, dt);
    const warded = boss.guardKind === 'ward' && boss.guard > 0;
    const limit = warded ? WARD_WORDS.maxWords : phase.maxWords;
    if (boss.windup === 0 && this.words.length < limit && (this.spawnTimer <= 0 || this.words.length === 0)) {
      for (let i = 0; i < (warded ? 1 : phase.volley); i++) this.spawnWord();
    }
    this.advancePhase(boss);
  }

  private updateBarrage(boss: Boss, def: BossDef, dt: number): void {
    const barrage = def.barrage;
    if (!barrage) return;
    this.barrageTimer -= dt;
    if (this.barrageTimer > barrage.warn) return;
    if (!boss.targetLanes.length) {
      const arrows = barrage.arrows[boss.phase - 1] ?? barrage.arrows[0];
      const lanes = this.freeLanes(this.rightEdge - 8 - this.widthFor('x'.repeat(ARROW_LENGTHS[1])));
      while (boss.targetLanes.length < arrows && lanes.length) {
        boss.targetLanes.push(...lanes.splice(Math.floor(Math.random() * lanes.length), 1));
      }
      this.events.push({ type: 'bossWindup' });
    }
    boss.windup = Math.min(1, Math.max(0.01, 1 - this.barrageTimer / barrage.warn));
    if (this.barrageTimer > 0) return;
    for (const lane of boss.targetLanes) this.spawnWord(lane);
    boss.targetLanes = [];
    boss.windup = 0;
    this.barrageTimer = barrage.every;
    this.spawnTimer = Math.max(this.spawnTimer, 2);
  }

  private advancePhase(boss: Boss): void {
    const def = this.bossDef;
    const next = def?.phases[boss.phase];
    if (!def || !next || boss.hp > boss.maxHp * next.at) return;
    boss.phase++;
    if (def.guard) boss.guard = boss.maxGuard = def.guard.charges[boss.phase - 2] ?? 0;
    this.events.push({ type: 'bossPhase', id: def.id, phase: boss.phase });
  }

  private animateDeath(boss: Boss, dt: number): void {
    this.deathTimer += dt;
    boss.death = Math.min(1, this.deathTimer / BOSS_DEATH_SECONDS);
    if (boss.death >= 1) this.winCombat();
  }

  private endWave(): void {
    if (this.waveIndex < this.waveCount) this.startWave(this.waveIndex + 1);
    else if (this.spec?.bossId) this.summonBoss(this.spec);
    else this.winCombat();
  }

  private startWave(index: number): void {
    const spec = this.spec;
    if (!spec) return;
    this.waveIndex = index;
    this.toSpawn = spec.waves[index - 1] ?? 0;
    this.clearTimer = 0;
    this.spawnTimer = index === 1 ? 0.6 : 1.4;
    this.events.push({ type: 'waveStart', stage: spec.stage, wave: index, waves: spec.waves.length, kind: spec.kind });
  }

  private summonBoss(spec: CombatSpec): void {
    if (!spec.bossId) return;
    const def: BossDef = BOSSES[spec.bossId];
    this.bossDef = def;
    this.introTimer = BOSS_INTRO_SECONDS;
    this.deathTimer = this.clearTimer = 0;
    this.spawnTimer = 0.3;
    this.boss = {
      id: def.id, name: def.name, phase: 1, entrance: 0, death: 0, hp: spec.bossHp, maxHp: spec.bossHp,
      weakLetters: this.tracker.getWeakestLetters(3, HARD_LETTERS[this.lang]),
      guard: 0, maxGuard: 0, guardKind: def.guard?.kind ?? null, windup: 0, targetLanes: [],
    };
    this.barrageTimer = def.barrage?.every ?? 0;
    this.events.push({ type: 'bossIntro', name: def.name, weakLetters: this.boss.weakLetters });
  }

  // ---- CardApi ----

  heal(amount: number): void {
    this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + amount);
  }

  hurt(amount: number): void {
    this.stats.hp -= amount;
    this.events.push({ type: 'damage', shielded: false });
    if (this.stats.hp <= 0) this.endRun();
  }

  addShield(amount: number): void {
    this.stats.shield = Math.min(3, this.stats.shield + amount);
  }

  changeMaxHp(delta: number): void {
    this.stats.maxHp = Math.max(1, this.stats.maxHp + delta);
    this.stats.hp = Math.min(this.stats.hp, this.stats.maxHp);
  }

  freeze(seconds: number): void {
    this.frozenFor = Math.max(this.frozenFor, seconds);
  }

  pushBack(distance: number): void {
    // Sağdakinden başlanır ki arkadaki kart öndekine yer açsın.
    for (const word of [...this.words].sort((a, b) => b.x - a.x)) this.nudge(word, distance);
  }

  destroyMostDangerous(): void {
    const victim = this.words
      .filter((w) => w.id !== this.targetId && w.typed < w.text.length)
      .sort((a, b) => a.x - b.x)[0];
    // Zincirin kendini tetiklememesi için onWordComplete yayınlanmaz.
    if (victim) this.removeCompleted(victim);
  }

  // ---- İç işleyiş ----

  private target(): Word | undefined {
    return this.words.find((w) => w.id === this.targetId);
  }

  /** Kelimeyi sağa iter; ekrandan taşmaz ve arkasındaki karta binmez. */
  private nudge(word: Word, distance: number): void {
    const width = this.widthOf(word);
    let limit = this.rightEdge - width;
    for (const other of this.words) {
      if (other !== word && other.lane === word.lane && other.x > word.x) {
        limit = Math.min(limit, other.x - WORLD.wordGap - width);
      }
    }
    word.x = Math.max(word.x, Math.min(word.x + distance, limit));
  }

  private miss(char: string, word: Word | null): void {
    this.misses++;
    const expected = word?.text[word.typed];
    if (word && expected) this.tracker.recordError(expected, word.text[word.typed - 1] ?? null);
    if (word) this.flawed.add(word.id);
    // İkinci evreden itibaren boss hatalarından beslenir.
    if (this.boss && this.boss.phase >= 2 && this.boss.hp > 0 && ++this.bossMisses % 5 === 0) {
      this.boss.hp = Math.min(this.boss.maxHp, this.boss.hp + 1);
    }
    const ctx = { char, preventComboReset: false };
    this.events.push({ type: 'keyMiss', wordId: word?.id ?? null });
    this.bus.emit('onKeyMiss', ctx, this);
    if (!ctx.preventComboReset) this.combo = 0;
  }

  private completeWord(word: Word): void {
    const comboBonus = 1 + Math.min(this.combo, 50) / 25;
    const duration = this.clock - (this.wordStartedAt.get(word.id) ?? this.clock);
    const ctx = {
      word,
      score: word.text.length * 10 * comboBonus * this.stats.scoreMult * (word.unit === 'elite' ? 1.5 : 1),
      flawless: !this.flawed.has(word.id),
      fast: duration <= (word.text.length - 1) * FAST_SECONDS_PER_LETTER,
    };
    this.wordsTyped++;
    // Skor hook'ları puan eklenmeden önce çalışır.
    this.bus.emit('onWordComplete', ctx, this);
    this.removeCompleted(word, Math.round(ctx.score));
  }

  private removeCompleted(word: Word, score = 0): void {
    this.words = this.words.filter((w) => w !== word);
    if (this.targetId === word.id) this.targetId = null;
    this.score += score;
    this.events.push({
      type: 'wordComplete', isBoss: word.isBoss, score, combo: this.combo,
      x: word.x + (word.text.length * WORLD.charWidth * this.textScale) / 2, y: word.y,
      unitX: word.x + this.widthOf(word) - (UNIT_SPACE * this.textScale) / 2, unit: word.unit,
    });
    if (word.isBoss && this.boss && this.boss.hp > 0) {
      const damage = word.elite ? 2 : 1;
      if (this.boss.guard > 0) {
        this.boss.guard = Math.max(0, this.boss.guard - damage);
        this.events.push({ type: 'bossGuard', broken: this.boss.guard === 0 });
        return;
      }
      this.boss.hp = Math.max(0, this.boss.hp - damage);
      if (this.boss.hp === 0) {
        this.bossesDefeated++;
        this.words = [];
        this.targetId = null;
        this.frozenFor = 0;
        const bonus = Math.round(500 * this.wave * this.stats.scoreMult);
        this.score += bonus;
        this.events.push({ type: 'bossDefeated', score: bonus });
      }
    }
  }

  private moveWords(dt: number): void {
    const survivors: Word[] = [];
    let breaches = 0;
    for (const word of this.words) {
      word.x -= word.speed * this.stats.speedMult * dt;
      if (word.x > WORLD.defenseX) survivors.push(word);
      else {
        breaches++;
        if (word.elite && this.boss) this.boss.hp = Math.min(this.boss.maxHp, this.boss.hp + 2);
        if (word.id === this.targetId) this.targetId = null;
      }
    }
    this.words = survivors;
    for (let i = 0; i < breaches && !this.isOver(); i++) {
      if (this.stats.shield > 0) {
        this.stats.shield--;
        this.events.push({ type: 'damage', shielded: true });
      } else this.hurt(1);
    }
  }

  private isOver(): boolean {
    return this.phase === 'gameOver';
  }

  private endRun(): void {
    if (this.isOver()) return;
    this.stats.hp = 0;
    this.phase = 'gameOver';
    this.events.push({ type: 'gameOver' });
  }

  startCombat(spec: CombatSpec): void {
    this.clearBoard();
    this.spec = spec;
    this.stage = spec.stage;
    this.floor = spec.floor;
    this.wave = spec.level;
    this.phase = 'playing';
    this.waveStartedAt = this.clock;
    // Sis, elit kuralından ya da karttan gelebilir; her savaş başında yeniden hesaplanır.
    this.stats.fogged = spec.modifier === 'inkfog' || this.deck.some((c) => c.id === 'fog');
    this.startWave(1);
    // Kartların "dalga başı" etkileri savaş başına bir kez çalışır.
    this.bus.emit('onWaveStart', { wave: this.wave, isBoss: spec.kind === 'boss' }, this);
  }

  private clearBoard(): void {
    this.words = [];
    this.targetId = null;
    this.boss = null;
    this.frozenFor = this.clearTimer = 0;
    this.toSpawn = this.bossMisses = this.waveIndex = this.introTimer = this.deathTimer = this.lastBossLength = 0;
    this.bossDef = null;
    this.used.clear();
    this.wordStartedAt.clear();
    this.flawed.clear();
  }

  private winCombat(): void {
    this.clearBoard();
    this.phase = 'encounter';
    this.events.push({ type: 'combatWon' });
  }

  /** `arrowLane` verilirse kelime bir ok salvosunun parçasıdır. */
  private spawnWord(arrowLane?: number): void {
    const boss = this.boss;
    const warded = boss !== null && boss.guardKind === 'ward' && boss.guard > 0;
    const range = arrowLane !== undefined ? ARROW_LENGTHS : warded ? WARD_WORDS.lengths : undefined;
    const phase = boss && this.bossDef?.phases[boss.phase - 1];
    const stage = floorConfig(this.stage);
    const state: PickState = { used: this.used, onScreen: this.words.map((w) => w.text) };
    const text = boss
      ? pickBossWord(WORDS[this.lang], this.stage, boss.phase, state,
        (w) => this.bossScore(w, boss.weakLetters), this.lastBossLength, Math.random, range)
      // 'tomes' elit kuralı oranları uzun kelimelere kaydırır.
      : pickEnemyWord(WORDS[this.lang], this.stage, this.waveIndex, state, this.spec?.modifier === 'tomes' ? 15 : 0);
    const unit = boss ? 'herald' : this.unitFor(text);
    const elite = phase ? this.nextId % phase.eliteEvery === 0 : false;
    const width = this.widthFor(text);
    const x = this.rightEdge - 8 - width;
    const free = this.freeLanes(x);
    const lane = arrowLane !== undefined && free.includes(arrowLane) ? arrowLane
      : free.length ? randomItem(free) : null;
    // Sağ taraf doluysa bir sonraki karede yeniden denenir.
    if (lane === null) return;
    this.used.add(text);
    if (boss) this.lastBossLength = text.length;

    // Zorluk, hıza değil hatta varış süresine göre ayarlanır: ekran genişliğinden bağımsız.
    const seconds = 552 / (26 + Math.min(this.wave, 20) * 3.2);
    // Uzun kelimelere belirgin biçimde daha fazla süre tanınır.
    const lengthFactor = 1.2 - Math.min(text.length, 12) * 0.04;
    const modifier = warded ? WARD_WORDS.speed : phase ? phase.speed : this.spec?.modifier === 'swift' ? 1.18 : 1;
    const ramp = 1 + (this.waveIndex - 1) * WAVES.speedStep;
    const unitSpeed = unit === 'fast' ? 1.15 : unit === 'armored' ? 0.92 : 1;
    const speed = ((x - WORLD.defenseX) / seconds) * lengthFactor * modifier * stage.speed * ramp * unitSpeed;
    const word: Word = {
      id: this.nextId++, text, typed: 0, x, lane,
      y: WORLD.laneTop + lane * WORLD.laneGap,
      speed: Math.min(speed * (elite ? 1.15 : 1), this.catchUpLimit(lane, x)),
      unit,
      elite,
      isBoss: boss !== null,
    };
    this.words.push(word);
    if (!boss) this.toSpawn--;
    const base = Math.max(1, 2.4 - this.wave * 0.12) * stage.spawn * (1 - (this.waveIndex - 1) * WAVES.spawnStep);
    this.spawnTimer = phase ? (warded ? WARD_WORDS.spawnEvery : phase.spawnEvery) * stage.spawn : base;
    if (boss) this.events.push({ type: 'bossAttack' });
    this.bus.emit('onWordSpawn', { word }, this);
  }

  private unitFor(text: string): UnitKind {
    const eliteChance = this.spec?.kind === 'elite' ? 0.25 : this.stage > 1 ? 0.08 : 0;
    if (Math.random() < eliteChance) return 'elite';
    if (text.length >= 8) return 'armored';
    return text.length <= 5 && Math.random() < 0.4 ? 'fast' : 'infantry';
  }

  /** Boss sahnedeyken sağ bölge ona aittir. */
  private get rightEdge(): number {
    return this.worldWidth - (this.boss ? BOSS_ZONE : 8);
  }

  /** Sağ bölgesi müsait şeritler; boş şeritler varsa yalnızca onlar. */
  private freeLanes(spawnX: number): number[] {
    // Boss savaşında en üst şerit can çubuğunun altında kalır; kullanılmaz.
    const lanes = Array.from({ length: WORLD.laneCount }, (_, i) => i).slice(this.boss ? 1 : 0);
    const empty = lanes.filter((lane) => this.words.every((w) => w.lane !== lane));
    return empty.length ? empty : lanes.filter((lane) =>
      this.words.every((w) => w.lane !== lane || w.x + this.widthOf(w) + WORLD.wordGap <= spawnX));
  }

  /** Yeni kelimenin, öndeki hatta varmadan ona yetişemeyeceği en yüksek hız. */
  private catchUpLimit(lane: number, spawnX: number): number {
    let limit = Infinity;
    for (const front of this.words) {
      if (front.lane !== lane) continue;
      const arrival = (front.x - WORLD.defenseX) / front.speed;
      const room = spawnX - WORLD.defenseX - this.widthOf(front) - WORLD.wordGap;
      limit = Math.min(limit, Math.max(room, 40) / arrival);
    }
    return limit;
  }

  /** Kart + arkasındaki asker. */
  private widthOf(word: Word): number {
    return this.widthFor(word.text);
  }

  private widthFor(text: string): number {
    return (text.length * WORLD.charWidth + UNIT_SPACE) * this.textScale;
  }

  /** Harf başına zayıflık yoğunluğu; hedef harfler ayrıca ağırlıklandırılır. */
  private bossScore(word: string, weak: readonly string[]): number {
    let total = 0;
    for (let i = 0; i < word.length; i++) {
      const char = word.charAt(i);
      total += this.tracker.getWeaknessScore(char);
      if (weak.includes(char)) total += 1;
      if (i > 0) total += this.tracker.getBigramScore(word.slice(i - 1, i + 1)) * 0.5;
    }
    return total / word.length;
  }
}

function findCard(id: string): Card {
  const card = CARDS.find((c) => c.id === id);
  if (!card) throw new Error(`Bilinmeyen kart: ${id}`);
  return card;
}

function randomItem<T>(items: readonly T[]): T {
  const item = items[Math.floor(Math.random() * items.length)];
  if (item === undefined) throw new Error('Boş listeden seçim yapılamaz');
  return item;
}
