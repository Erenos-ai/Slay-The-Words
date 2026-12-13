import { BOSSES, type BossId } from '../core/bosses';
import { CARDS } from '../core/Cards';
import type { Pending } from '../core/map/types';
import { actForStage, roman } from '../core/run/acts';
import type { Run } from '../core/run/Run';
import { upper } from '../core/turkish';
import type { DeckCard, GameEvent, GamePhase, GameView, Settings, Statistics } from '../core/Types';
import { ActTransition } from './ActTransition';
import { CardFan } from './CardFan';
import { CardTree } from './CardTree';
import { button, element } from './dom';
import * as encounters from './encounters';
import { speakerIcon } from './icons';
import { MapScreen } from './MapScreen';
import { Hud } from './Hud';
import * as screens from './screens';
import { STRINGS } from './strings';

/** Dalga sonunda hâlâ yazan oyuncunun yanlışlıkla seçim yapmasını önler. */
const PICK_DELAY_MS = 600;

export interface UIActions {
  newRun(): void;
  continueRun(): void;
  resume(): void;
  pause(): void;
  menu(): void;
  applySettings(): void;
  stats(): Statistics;
  quit(): void;
  uiSound(kind: 'hover' | 'click'): void;
}

/** DOM arayüzü: menüler, kart destesi, HUD, dalga pankartı. Oyun kuralı içermez. */
export class UIManager {
  private page: screens.Page = 'root';
  private phase: GamePhase | null = null;
  private rendered = '';
  private revision = 0;
  private openedAt = 0;
  private focusKey: string | undefined;
  private newBest = false;
  private fan: CardFan | null = null;
  private tree: CardTree | null = null;
  private readonly treeSeen = new Set<string>();
  private picker: { purpose: encounters.Picker; done: (index: number) => void } | null = null;
  private confirming = false;
  private readonly overlay = element('div', 'overlay');
  private readonly banner = element('div', 'banner');
  private readonly toast = element('div', 'toast');
  private readonly mute: HTMLButtonElement;
  private readonly hud: Hud;
  private readonly transition: ActTransition;
  private hovered: Element | null = null;

  constructor(
    root: HTMLElement,
    private readonly settings: Settings,
    private readonly actions: UIActions,
    private readonly run: Run,
  ) {
    this.hud = new Hud(root, () => actions.pause());
    this.mute = button('mute', '', () => {
      settings.muted = !settings.muted;
      this.changed(true);
    });
    for (const node of [this.banner, this.toast]) {
      node.hidden = true;
      node.addEventListener('animationend', () => { node.hidden = true; });
    }
    root.append(this.banner, this.toast, this.overlay, this.mute);
    this.transition = new ActTransition(root);
    root.addEventListener('click', (e) => {
      if (e.target instanceof Element && e.target.closest('button:not(:disabled)')) actions.uiSound('click');
    }, true);
    this.overlay.addEventListener('pointerover', (e) => {
      const target = e.target instanceof Element ? e.target.closest('button.btn:not(:disabled)') : null;
      if (target && target !== this.hovered) actions.uiSound('hover');
      this.hovered = target;
    });
    document.addEventListener('fullscreenchange', () => { this.revision++; });
  }

  private get acceptsPick(): boolean {
    return performance.now() - this.openedAt >= PICK_DELAY_MS;
  }

  setLayout(scale: number, top: number): void {
    const style = document.documentElement.style;
    style.setProperty('--ui', String(Math.min(1.5, Math.max(0.65, scale))));
    style.setProperty('--top', `${top}px`);
  }

  setResult(newBest: boolean): void {
    this.newBest = newBest;
  }

  // ---- Klavye ----

  /** Alt sayfadan geri döner; zaten kökteyse false. */
  back(): boolean {
    if (this.picker) {
      this.picker = null;
      this.revision++;
      return true;
    }
    if (this.page === 'root') return false;
    this.focusKey = this.page;
    this.page = 'root';
    return true;
  }

  /** Act geçiş perdesi açıkken klavye yalnızca onu atlar. */
  get transitioning(): boolean {
    return this.transition.active;
  }

  skipTransition(): void {
    this.transition.skip();
  }

  /** Ağaçta yatay oklar da gezinir. */
  get inTree(): boolean {
    return this.page === 'tree';
  }

  get hasCards(): boolean {
    return this.fan !== null;
  }

  pickCard(index: number): void {
    this.fan?.pick(index);
  }

  moveCard(step: number): void {
    this.fan?.move(step);
  }

  moveFocus(step: number): void {
    const items = [...this.overlay.querySelectorAll<HTMLElement>('button:not([disabled]):not([aria-disabled="true"]), input')];
    if (!items.length) return;
    const current = items.indexOf(document.activeElement as HTMLElement);
    const start = current < 0 ? (step > 0 ? -1 : 0) : current;
    items[(start + step + items.length) % items.length]?.focus();
  }

  // ---- Olaylar ----

  handle(event: GameEvent): void {
    const lang = this.settings.lang;
    const text = STRINGS[lang];
    if (event.type === 'synergy') {
      this.toast.replaceChildren(element('strong', '', text.synergy(text.build[event.build], event.need)));
      replay(this.toast);
    }
    if (event.type === 'actStart') {
      this.transition.show(actForStage(event.stage), lang, this.settings.reducedMotion);
      return;
    }
    if (event.type === 'bossPhase') {
      const [title, detail] = text.bossPhases[event.id as BossId]?.[event.phase - 2] ?? [];
      if (title) this.showBanner(title, detail ?? '', true);
      return;
    }
    if (event.type === 'bossIntro') {
      const letters = event.weakLetters.map((c) => upper(c, lang)).join(', ');
      this.showBanner(event.name[lang], text.weakness(letters), true);
      return;
    }
    if (event.type !== 'waveStart') return;
    const stage = `${text.wave} ${roman(event.stage)}`;
    const count = text.waveOf(event.wave, event.waves);
    if (event.wave > 1) {
      this.showBanner(count, event.kind === 'boss' && event.wave === event.waves ? text.bossNext : '', false);
    } else if (event.kind === 'elite') {
      const id = this.run.state?.pending?.nodeId;
      const modifier = id ? this.run.combatSpec(this.run.node(id)).modifier : null;
      this.showBanner(`${stage} — ${text.elite}`, modifier ? text.modifiers[modifier] : count, true);
    } else {
      const name = text.waveNames[(this.run.current.floor + event.stage) % text.waveNames.length] ?? '';
      this.showBanner(`${stage} — ${name}`, count, event.kind === 'boss');
    }
  }

  private showBanner(title: string, detail: string, danger: boolean): void {
    this.banner.replaceChildren(element('strong', '', title));
    if (detail) this.banner.append(element('span', '', detail));
    this.banner.classList.toggle('boss-banner', danger);
    replay(this.banner);
  }

  sync(view: GameView): void {
    this.hud.update(view);
    if (view.phase !== this.phase) {
      this.phase = view.phase;
      this.page = 'root';
      this.focusKey = undefined;
      this.picker = null;
      this.confirming = false;
      this.openedAt = performance.now();
      if (view.phase !== 'playing' && view.phase !== 'paused') this.banner.hidden = true;
      if (view.phase === 'menu' || view.phase === 'gameOver') this.toast.hidden = true;
    }
    const key = `${view.phase}|${this.page}|${this.settings.lang}|${this.revision}|${this.run.version}`;
    if (key === this.rendered) return;
    this.rendered = key;
    this.render(view);
  }

  private render(view: GameView): void {
    const lang = this.settings.lang;
    document.documentElement.lang = lang;
    document.title = STRINGS[lang].pageTitle;
    this.applyTheme(view);
    document.body.classList.toggle('calm', this.settings.reducedMotion);
    this.syncMute();

    const context: screens.ScreenContext = {
      lang,
      settings: this.settings,
      stats: () => this.actions.stats(),
      go: (page) => this.go(page),
      changed: (rerender) => this.changed(rerender),
      fullscreen: () => {
        const request = document.fullscreenElement
          ? document.exitFullscreen()
          : document.documentElement.requestFullscreen();
        request.catch(() => { this.revision++; });
      },
    };

    this.fan = null;
    this.tree = null;
    this.overlay.replaceChildren();
    this.overlay.hidden = view.phase === 'playing';
    this.overlay.className = `overlay screen-${view.phase} page-${this.page}`;

    if (view.phase === 'playing') return;
    if ((view.phase === 'map' || view.phase === 'encounter') && this.run.state) {
      this.renderRun(view);
      return;
    }

    const screen = this.screen(view, context);
    if (view.phase === 'menu' && performance.now() - this.openedAt < 100) screen.classList.add('intro');
    this.overlay.append(screen);
    this.restoreFocus();
    this.revealTree();
  }

  private cardTree(deck: readonly DeckCard[]): HTMLElement {
    this.tree = new CardTree({
      lang: this.settings.lang, deck, seen: this.treeSeen, onBack: () => { this.back(); },
    });
    return this.tree.root;
  }

  /** Ağaç ölçüsünü ancak ekrana eklendikten sonra hesaplayabilir. */
  private revealTree(): void {
    this.tree?.reveal();
  }

  private restoreFocus(): void {
    const target =
      (this.focusKey && this.overlay.querySelector<HTMLElement>(`[data-key="${this.focusKey}"]`)) ||
      this.overlay.querySelector<HTMLElement>('[data-autofocus], [data-key="back"]') ||
      this.overlay.querySelector<HTMLElement>('.stack button:not([disabled]), .panel button:not([disabled])');
    target?.focus();
  }

  /** Harita ve karşılaşma ekranları: üst bilgi paneli + içerik. */
  private renderRun(view: GameView): void {
    const lang = this.settings.lang;
    const run = this.run;
    const state = run.state!;
    const redraw = (): void => { this.revision++; };
    const context: encounters.EncounterContext = {
      run, view, lang,
      pickCard: (purpose, done) => {
        this.picker = { purpose, done };
        redraw();
      },
    };
    const bar = encounters.runBar(context, () => this.go('deck'), () => this.go('tree'), () => this.actions.pause());
    const body = element('div', 'run-body');
    this.overlay.classList.add('run-screen');
    // Ağaç tüm ekranı kullanır; kendi başlığı ve Geri düğmesi vardır.
    if (this.page !== 'tree') this.overlay.append(bar);
    this.overlay.append(body);

    if (this.page === 'tree') {
      body.classList.add('is-map');
      body.append(this.cardTree(run.deck));
      this.revealTree();
    } else if (this.page === 'deck') {
      body.append(encounters.deckPanel(view, state.engine.deck, lang, () => { this.back(); }));
    } else if (this.picker) {
      const { purpose, done } = this.picker;
      body.append(encounters.pickerPanel(state.engine.deck, purpose, lang, (index) => {
        this.picker = null;
        done(index);
        redraw();
      }, () => { this.back(); }));
    } else if (view.phase === 'map') {
      const map = new MapScreen(run, lang, this.settings.reducedMotion, (id) => { run.enter(id); });
      body.classList.add('is-map');
      body.append(map.root, element('p', 'map-hint', STRINGS[lang].mapHint));
      map.reveal();
      return;
    } else {
      const pending = state.pending;
      if (pending?.kind === 'reward' || pending?.kind === 'floorClear') body.append(this.reward(view, pending));
      else if (pending?.kind === 'rest') body.append(encounters.restPanel(context));
      else if (pending?.kind === 'shop') body.append(encounters.shopPanel(context, pending.items));
      else if (pending?.kind === 'event') body.append(encounters.eventPanel(context, pending));
      else if (pending?.kind === 'treasure') body.append(encounters.treasurePanel(context, pending));
    }
    if (!this.fan) this.restoreFocus();
  }

  private reward(view: GameView, pending: Extract<Pending, { kind: 'reward' | 'floorClear' }>): HTMLElement {
    const lang = this.settings.lang;
    const text = STRINGS[lang];
    const panel = element('div', 'panel wide reward');
    const relic = view.relics.find((r) => r.id === pending.relicId);
    const loot = [`● ${text.goldGain(pending.gold)}`];
    if (relic) loot.push(`◈ ${text.relicGain(relic.name[lang])} — ${relic.description[lang]}`);
    if (pending.kind === 'floorClear') {
      const stats = element('dl', 'table floor-stats');
      const rows: [string, string][] = [
        [text.score, String(pending.score)], [text.highestCombo, String(pending.bestCombo)],
        [text.totalWords, String(pending.words)], [text.accuracy, `%${Math.round(pending.accuracy * 100)}`],
      ];
      for (const [name, value] of rows) stats.append(element('dt', '', name), element('dd', '', value));
      panel.classList.add('floor-clear');
      panel.append(element('h2', '', text.floorCleared(roman(view.stage))), stats);
    } else panel.append(element('h2', '', relic ? text.rewardElite : text.rewardTitle));
    panel.append(element('p', 'loot', loot.join('  ·  ')));
    const cards = pending.cardIds.flatMap((id) => CARDS.filter((c) => c.id === id));
    if (cards.length) {
      this.fan = new CardFan(view, () => this.acceptsPick,
        (i) => this.run.takeReward(i), this.settings.reducedMotion, cards);
      panel.append(element('p', '', text.pick), this.fan.root);
    }
    const label = pending.kind === 'floorClear' ? text.nextFloor : cards.length ? text.skip : text.continue;
    const skip = button(pending.kind === 'floorClear' ? 'btn' : 'btn secondary', label,
      () => { if (this.acceptsPick) this.run.takeReward(null); });
    panel.append(skip);
    return panel;
  }

  private screen(view: GameView, context: screens.ScreenContext): HTMLElement {
    switch (this.page) {
      case 'howto': return screens.howToPlay(context);
      case 'settings': return screens.settingsScreen(context);
      case 'stats': return screens.statistics(context);
      case 'quit': return screens.quitScreen(context);
      case 'tree':
        return this.cardTree(view.phase === 'menu' ? this.run.savedDeck() : this.run.deck);
      case 'deck':
      case 'root':
        break;
    }
    const menu = (): void => this.actions.menu();
    if (view.phase === 'paused') return screens.pauseScreen(context, () => this.actions.resume(), menu);
    if (view.phase === 'gameOver') {
      return screens.gameOverScreen(view, STRINGS[context.lang], this.newBest,
        () => { if (this.acceptsPick) this.actions.newRun(); }, menu);
    }
    if (view.phase === 'victory') {
      const text = STRINGS[context.lang];
      return screens.gameOverScreen(view, text, this.newBest,
        () => { if (this.acceptsPick) this.actions.newRun(); }, menu,
        text.victory, text.victoryText(BOSSES[this.run.act.bossId].name[context.lang]));
    }
    const hasSave = this.run.hasSave();
    return screens.mainMenu(context, {
      hasSave,
      confirming: this.confirming,
      resume: () => this.actions.continueRun(),
      newRun: () => {
        // Kayıtlı run varsa ikinci tıklama onaydır.
        if (hasSave && !this.confirming) {
          this.confirming = true;
          this.focusKey = 'play';
          this.revision++;
        } else this.actions.newRun();
      },
    });
  }

  /** Arayüz renkleri güncel Act'ten; menüde varsayılan altın-bordo kalır. */
  private applyTheme(view: GameView): void {
    const { theme } = actForStage(view.phase === 'menu' ? 1 : view.stage);
    const style = document.documentElement.style;
    document.body.dataset.theme = theme.id;
    style.setProperty('--tint', theme.tint);
    style.setProperty('--accent', theme.accent);
    style.setProperty('--accent-light', theme.accentLight);
    style.setProperty('--panel', `linear-gradient(175deg, ${theme.panelTop}, ${theme.panelBottom})`);
  }

  private go(page: screens.Page): void {
    if (page === 'root') {
      this.back();
      return;
    }
    this.focusKey = undefined;
    this.page = page;
    if (page === 'quit') this.actions.quit();
  }

  private changed(rerender: boolean): void {
    this.actions.applySettings();
    if (rerender) {
      const active = document.activeElement;
      this.focusKey = active instanceof HTMLElement ? active.dataset.key : undefined;
      this.revision++;
    }
  }

  private syncMute(): void {
    const text = STRINGS[this.settings.lang];
    const label = this.settings.muted ? text.soundOff : text.soundOn;
    this.mute.innerHTML = speakerIcon(this.settings.muted);
    this.mute.title = label;
    this.mute.setAttribute('aria-label', label);
  }
}

/** Gizleyip yeniden göstermek CSS animasyonunu baştan başlatır. */
function replay(node: HTMLElement): void {
  node.hidden = true;
  void node.offsetWidth;
  node.hidden = false;
}
