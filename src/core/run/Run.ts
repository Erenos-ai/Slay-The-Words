// Run akışı: harita ilerlemesi, karşılaşmalar, altın ve kayıt. Savaşı GameEngine yürütür.
import { CARDS, drawCards } from '../Cards';
import type { GameEngine } from '../GameEngine';
import { BALANCE, floorConfig, FLOORS, WAVES } from '../map/config';
import { generateMap } from '../map/generate';
import { createRng, pickOne, randomInt, randomSeed, type Rng } from '../map/rng';
import type { CombatModifier, CombatSpec, MapNode, Pending, ShopItem } from '../map/types';
import { RELICS } from '../Relics';
import type { DeckCard, Localized, RunSummary } from '../Types';
import { actForStage, type Act } from './acts';
import { EVENTS, type Effect, type EventChoice, type GameEventDef } from './events';
import { clearRun, loadRun, saveRun, type RunState } from './save';

export type RestAction = 'heal' | 'upgrade' | 'remove';

const MODIFIERS: readonly CombatModifier[] = ['swift', 'tomes', 'inkfog'];

export class Run {
  state: RunState | null = null;
  /** Her durum değişiminde artar; arayüz yeniden çizim için bakar. */
  version = 0;

  constructor(private readonly engine: GameEngine) {}

  // ---- Okuma ----

  get act(): Act {
    return actForStage(this.engine.stage);
  }

  get current(): MapNode {
    return this.node(this.state?.path.at(-1) ?? '0-0');
  }

  node(id: string): MapNode {
    const node = this.state?.map.nodes.find((n) => n.id === id);
    if (!node) throw new Error(`Düğüm yok: ${id}`);
    return node;
  }

  /** Şu anda seçilebilecek düğümler. */
  get available(): readonly string[] {
    return this.state && !this.state.pending ? this.current.next : [];
  }

  hasSave(): boolean {
    return loadRun() !== null;
  }

  /** Ana menüden bakılırken kayıtlı run'ın destesi. */
  savedDeck(): DeckCard[] {
    return loadRun()?.engine.deck ?? [];
  }

  /** O anki deste (savaş sırasında da güncel). */
  get deck(): readonly DeckCard[] {
    return this.engine.deck;
  }

  get maxHp(): number {
    return this.engine.stats.maxHp;
  }

  // ---- Run yaşam döngüsü ----

  start(seed = randomSeed()): void {
    clearRun();
    this.engine.newRun();
    this.state = {
      seed, map: generateMap(seed, this.act.id), path: ['0-0'], pending: null,
      gold: BALANCE.startGold, seenEvents: [], engine: this.engine.snapshot(),
    };
    this.engine.phase = 'map';
    this.commit();
  }

  resume(): boolean {
    const saved = loadRun();
    if (!saved) return false;
    this.state = saved;
    this.engine.restore(saved.engine);
    saved.map.actId = this.act.id;
    this.version++;
    if (saved.pending?.kind === 'combat') this.engine.startCombat(this.combatSpec(this.node(saved.pending.nodeId)));
    else this.engine.phase = saved.pending ? 'encounter' : 'map';
    return true;
  }

  /** Yeni run başlarken üzerine yazılacak kaydın özeti (istatistik için). */
  abandonedSummary(): RunSummary | null {
    const saved = loadRun();
    if (!saved || (saved.path.length < 2 && saved.engine.stage === 1)) return null;
    const e = saved.engine;
        return {
      score: e.score, wave: e.stage, bestCombo: e.bestCombo, peakWpm: e.peakWpm, words: e.wordsTyped,
      hits: e.hits, misses: e.misses, bossesDefeated: e.bossesDefeated,
    };
  }

  /** Savaş kaybedildi: kayıt silinir. */
  fail(): void {
    clearRun();
  }

  // ---- Harita ----

  enter(id: string): boolean {
    const state = this.state;
    if (!state || this.engine.phase !== 'map' || !this.available.includes(id)) return false;
    const node = this.node(id);
    const rng = createRng(state.seed, String(this.engine.stage), id, 'node');
    const pending = this.open(node, rng);
    if (!pending) return false;
    state.pending = pending;
    // Savaşta kayıt giriş anındaki durumdur: yarıda çıkılırsa savaş baştan başlar.
    this.commit();
    if (pending.kind === 'combat') this.engine.startCombat(this.combatSpec(node));
    else this.engine.phase = 'encounter';
    return true;
  }

  private open(node: MapNode, rng: Rng): Pending | null {
    const nodeId = node.id;
    switch (node.type) {
      case 'combat':
      case 'elite':
      case 'boss':
        return { kind: 'combat', nodeId };
      case 'rest':
        return { kind: 'rest', nodeId };
      case 'shop':
        return { kind: 'shop', nodeId, items: this.stock(rng) };
      case 'event':
        return { kind: 'event', nodeId, eventId: this.pickEvent(rng), result: null };
      case 'treasure': {
        const relicId = this.randomRelic(rng);
        return {
          kind: 'treasure', nodeId, relicId,
          gold: randomInt(rng, ...BALANCE.gold.treasure),
          cardId: this.randomCards(rng, 1, true)[0] ?? null,
        };
      }
      case 'start':
        return null;
    }
  }

  get stageCount(): number {
    return FLOORS.length;
  }

  combatSpec(node: MapNode): CombatSpec {
    const stage = this.engine.stage;
    const config = floorConfig(stage);
    const kind = node.type === 'boss' ? 'boss' : node.type === 'elite' ? 'elite' : 'normal';
    const base = BALANCE.level(node.floor);
    const level = kind === 'boss' ? BALANCE.bossLevel : base + (kind === 'elite' ? BALANCE.eliteLevelBonus : 0);
    const total = BALANCE.words[kind](base) + config.extraWords;
    return {
      kind, stage, floor: node.floor, level,
      waves: WAVES.shares[kind].map((share) => Math.max(2, Math.round(total * share))),
      bossId: kind === 'boss' ? actForStage(stage).bossId : null,
      bossHp: kind === 'boss' ? config.bossHp : 0,
      modifier: kind === 'elite' ? pickOne(createRng(this.state?.seed ?? '', String(stage), node.id, 'modifier'), MODIFIERS) : null,
    };
  }

  // ---- Karşılaşmalar ----

  combatWon(): void {
    const state = this.state;
    if (!state || state.pending?.kind !== 'combat') return;
    const node = this.node(state.pending.nodeId);
    if (node.type === 'boss' && this.engine.stage >= FLOORS.length) {
      state.path.push(node.id);
      state.pending = null;
      this.engine.phase = 'victory';
      this.version++;
      clearRun();
      return;
    }
    const rng = createRng(state.seed, String(this.engine.stage), node.id, 'reward');
    if (node.type === 'boss') return this.clearFloor(node, rng);
    const elite = node.type === 'elite';
    const bonus = this.engine.relics.reduce((sum, r) => sum + (r.goldBonus ?? 0), 0);
    const gold = Math.round(randomInt(rng, ...BALANCE.gold[elite ? 'elite' : 'normal']) * (1 + bonus));
    const relicId = elite ? this.randomRelic(rng) : null;
    state.gold += gold;
    if (relicId) this.engine.addRelic(relicId);
    state.pending = { kind: 'reward', nodeId: node.id, gold, relicId, cardIds: this.randomCards(rng, 3, elite) };
    this.engine.phase = 'encounter';
    this.commit();
  }

  /** Boss yenildi ama son kat değil: ödül ver, kat özetini göster. */
  private clearFloor(node: MapNode, rng: Rng): void {
    const state = this.state!;
    const result = this.engine.stageResult;
    const relicId = this.randomRelic(rng);
    const gold = BALANCE.floorReward.gold;
    state.gold += gold;
    if (relicId) this.engine.addRelic(relicId);
    state.pending = {
      kind: 'floorClear', nodeId: node.id, gold, relicId, ...result,
      cardIds: this.randomCards(rng, BALANCE.floorReward.cards, true),
    };
    this.engine.phase = 'encounter';
    this.commit();
  }

  takeReward(index: number | null): void {
    const pending = this.state?.pending;
    if (pending?.kind !== 'reward' && pending?.kind !== 'floorClear') return;
    const id = index === null ? null : pending.cardIds[index];
    if (id) this.engine.addCard(id);
    if (pending.kind === 'floorClear') this.advanceFloor();
    else this.finish();
  }

  private advanceFloor(): void {
    const state = this.state!;
    this.engine.nextStage();
    state.map = generateMap(`${state.seed}-${this.engine.stage}`, this.act.id);
    state.path = ['0-0'];
    state.pending = null;
    this.engine.phase = 'map';
    this.commit();
  }

  rest(action: RestAction, deckIndex = -1): void {
    if (this.state?.pending?.kind !== 'rest') return;
    if (action === 'heal') this.engine.heal(Math.ceil(this.maxHp * BALANCE.restHeal));
    else if (!this.engine.deck[deckIndex]) return;
    else if (action === 'upgrade') {
      if (this.engine.deck[deckIndex]?.upgraded) return;
      this.engine.upgradeCard(deckIndex);
    } else this.engine.removeCard(deckIndex);
    this.finish();
  }

  buy(key: string, deckIndex = -1): boolean {
    const state = this.state;
    if (!state || state.pending?.kind !== 'shop') return false;
    const item = state.pending.items.find((i) => i.key === key);
    if (!item || item.sold || state.gold < item.price) return false;
    if (item.kind === 'card' && item.ref) this.engine.addCard(item.ref);
    else if (item.kind === 'relic' && item.ref) this.engine.addRelic(item.ref);
    else if (item.kind === 'heal') {
      if (this.engine.stats.hp >= this.maxHp) return false;
      this.engine.heal(BALANCE.shop.heal.amount);
    } else {
      const entry = this.engine.deck[deckIndex];
      if (!entry || (item.kind === 'upgrade' && entry.upgraded)) return false;
      if (item.kind === 'upgrade') this.engine.upgradeCard(deckIndex);
      else this.engine.removeCard(deckIndex);
    }
    state.gold -= item.price;
    item.sold = true;
    this.commit();
    return true;
  }

  /** Dükkân, hazine ve sonuçlanmış olaydan ayrılış. */
  leave(): void {
    const pending = this.state?.pending;
    if (!pending) return;
    if (pending.kind === 'treasure') {
      this.state!.gold += pending.gold;
      if (pending.relicId) this.engine.addRelic(pending.relicId);
      if (pending.cardId) this.engine.addCard(pending.cardId);
    } else if (pending.kind !== 'shop' && !(pending.kind === 'event' && pending.result)) return;
    this.finish();
  }

  // ---- Olaylar ----

  event(id: string): GameEventDef {
    const event = EVENTS.find((e) => e.id === id) ?? EVENTS[0];
    if (!event) throw new Error('Tanımlı olay yok');
    return event;
  }

  canChoose(choice: EventChoice): boolean {
    const { gold = 0 } = this.state ?? {};
    return choice.effects.every((effect) => {
      switch (effect.kind) {
        case 'gold': return effect.amount >= 0 || gold >= -effect.amount;
        // Olaylar run'ı bitiremez.
        case 'hp': return effect.amount >= 0 || this.engine.stats.hp > -effect.amount;
        case 'maxHp': return effect.amount >= 0 || this.maxHp > -effect.amount;
        case 'remove': return this.engine.deck.length > 0;
        case 'upgrade': return this.engine.deck.some((c) => !c.upgraded);
        case 'relic': return this.engine.relics.length < RELICS.length;
        default: return true;
      }
    });
  }

  chooseEvent(index: number): void {
    const state = this.state;
    const pending = state?.pending;
    if (!state || pending?.kind !== 'event' || pending.result) return;
    const choice = this.event(pending.eventId).choices[index];
    if (!choice || !this.canChoose(choice)) return;
    const rng = createRng(state.seed, pending.nodeId, 'outcome', String(index));
    pending.result = choice.effects.map((effect) => this.applyEffect(effect, rng));
    this.commit();
  }

  private applyEffect(effect: Effect, rng: Rng): Localized {
    const state = this.state!;
    const signed = (n: number): string => (n > 0 ? `+${n}` : String(n));
    const nothing: Localized = { tr: 'Hiçbir şey olmadı.', en: 'Nothing happens.' };
    const named = (tr: string, en: string, name: Localized): Localized =>
      ({ tr: `${tr}: ${name.tr}`, en: `${en}: ${name.en}` });
    switch (effect.kind) {
      case 'gold':
        state.gold += effect.amount;
        return { tr: `${signed(effect.amount)} altın`, en: `${signed(effect.amount)} gold` };
      case 'hp':
        if (effect.amount > 0) this.engine.heal(effect.amount);
        else this.engine.stats.hp += effect.amount;
        return { tr: `${signed(effect.amount)} can`, en: `${signed(effect.amount)} health` };
      case 'maxHp':
        this.engine.addMaxHp(effect.amount);
        return { tr: `${signed(effect.amount)} azami can`, en: `${signed(effect.amount)} max health` };
      case 'gamble':
        return rng() < 0.5 ? this.applyEffect({ kind: 'card', rare: true }, rng) : nothing;
      case 'card': {
        const id = this.randomCards(rng, 1, effect.rare ?? false)[0];
        const card = CARDS.find((c) => c.id === id);
        if (!card) return nothing;
        this.engine.addCard(card.id);
        return named('Yeni kart', 'New card', card.name);
      }
      case 'relic': {
        const relic = RELICS.find((r) => r.id === this.randomRelic(rng));
        if (!relic) return nothing;
        this.engine.addRelic(relic.id);
        return named('Yeni relic', 'New relic', relic.name);
      }
      case 'upgrade':
      case 'remove': {
        const indices = this.engine.deck
          .map((entry, i) => (effect.kind === 'remove' || !entry.upgraded ? i : -1))
          .filter((i) => i >= 0);
        if (!indices.length) return nothing;
        const index = pickOne(rng, indices);
        const card = CARDS.find((c) => c.id === this.engine.deck[index]?.id);
        if (!card) return nothing;
        if (effect.kind === 'upgrade') {
          this.engine.upgradeCard(index);
          return named('Geliştirildi', 'Upgraded', card.name);
        }
        this.engine.removeCard(index);
        return named('Desteden çıktı', 'Removed', card.name);
      }
    }
  }

  private pickEvent(rng: Rng): string {
    const state = this.state!;
    const pool = EVENTS.filter((e) => !e.actId || e.actId === this.act.id);
    let fresh = pool.filter((e) => !state.seenEvents.includes(e.id));
    if (!fresh.length) {
      state.seenEvents = [];
      fresh = pool;
    }
    const { id } = pickOne(rng, fresh);
    state.seenEvents.push(id);
    return id;
  }

  // ---- Yardımcılar ----

  private stock(rng: Rng): ShopItem[] {
    const items: ShopItem[] = [];
    const add = (kind: ShopItem['kind'], ref: string | null, price: number): void => {
      items.push({ key: `${kind}-${ref ?? ''}`, kind, ref, price, sold: false });
    };
    for (const id of this.randomCards(rng, BALANCE.shop.cards, false)) {
      add('card', id, BALANCE.shop.price[CARDS.find((c) => c.id === id)!.rarity]);
    }
    const relics = RELICS.filter((r) => !this.engine.relics.includes(r));
    for (let i = 0; i < BALANCE.shop.relics && relics.length; i++) {
      const [relic] = relics.splice(Math.floor(rng() * relics.length), 1);
      if (relic) add('relic', relic.id, relic.price);
    }
    add('heal', null, BALANCE.shop.heal.price);
    add('upgrade', null, BALANCE.shop.upgrade);
    add('remove', null, BALANCE.shop.remove);
    return items;
  }

  private randomCards(rng: Rng, count: number, minRare: boolean): string[] {
    const stacks = new Map(this.engine.owned.map((o) => [o.card.id, o.stacks]));
    return drawCards(count, stacks, rng, minRare).map((c) => c.id);
  }

  private randomRelic(rng: Rng): string | null {
    const pool = RELICS.filter((r) => !this.engine.relics.includes(r));
    return pool.length ? pickOne(rng, pool).id : null;
  }

  private finish(): void {
    const state = this.state;
    if (!state?.pending) return;
    state.path.push(state.pending.nodeId);
    state.pending = null;
    this.engine.phase = 'map';
    this.commit();
  }

  private commit(): void {
    if (!this.state) return;
    this.state.engine = this.engine.snapshot();
    saveRun(this.state);
    this.version++;
  }
}
