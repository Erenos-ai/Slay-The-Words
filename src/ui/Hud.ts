import { BUILDS, SYNERGIES } from '../core/Synergies';
import { roman } from '../core/run/acts';
import { upper } from '../core/turkish';
import type { GameView } from '../core/Types';
import { button, element } from './dom';
import { STRINGS } from './strings';

/** Üst bardaki rozetler ve aktif kartlar. Her karede çağrılır, DOM'a yalnızca değişiklikte dokunur. */
export class Hud {
  private readonly root = element('div', 'hud');
  private readonly healthLabel = element('span', 'label');
  private readonly hearts = element('div', 'seals');
  private readonly waveLabel = element('span', 'label');
  private readonly wave = element('strong', 'wave-number');
  private readonly score = element('span', 'score');
  private readonly wpm = element('strong');
  private readonly comboBadge = element('div', 'badge combo');
  private readonly waveInfo = element('span', 'wave-info');
  private readonly bossBar = element('div', 'boss-hud');
  private readonly bossName = element('strong');
  private readonly bossLetters = element('span', 'boss-letters');
  private readonly bossHp = element('span', 'boss-hp');
  private readonly bossGuard = element('div', 'boss-guard');
  private readonly bossFill = element('i');
  private readonly comboLabel = element('span', 'label');
  private readonly combo = element('strong');
  private readonly cards = element('div', 'owned');
  private readonly unlock = element('div', 'unlock');
  private readonly pause: HTMLButtonElement;
  private readonly cache = new Map<string, string>();
  private lastCombo = 0;
  private lastHealth = 0;

  constructor(parent: HTMLElement, onPause: () => void) {
    this.pause = button('pause', '❚❚', onPause);
    const health = element('div', 'badge health');
    health.append(this.healthLabel, this.hearts);
    const middle = element('div', 'badge middle');
    const row = element('div', 'wave-row');
    row.append(this.waveLabel, this.wave, this.score);
    middle.append(row, this.waveInfo);
    const bossTop = element('div', 'boss-top');
    bossTop.append(this.bossName, this.bossLetters, this.bossHp);
    const track = element('div', 'boss-track');
    track.append(this.bossFill, element('b'), element('b'));
    this.bossBar.append(bossTop, track, this.bossGuard);
    const speed = element('div', 'badge wpm');
    speed.append(element('span', 'label', 'WPM'), this.wpm);
    this.comboBadge.append(this.comboLabel, this.combo);
    const right = element('div', 'right');
    right.append(speed, this.comboBadge);
    this.root.append(health, middle, right);
    parent.append(this.root, this.bossBar, this.cards, this.unlock, this.pause);
  }

  update(view: GameView): void {
    const visible = view.inCombat;
    for (const node of [this.root, this.cards, this.unlock]) node.hidden = !visible;
    if (!visible) this.bossBar.hidden = true;
    this.pause.hidden = view.phase !== 'playing';
    if (!visible) return;
    const text = STRINGS[view.lang];
    const { stats, boss } = view;

    this.pause.title = text.pause;
    this.pause.setAttribute('aria-label', text.pause);
    if (stats.hp < this.lastHealth) {
      this.hearts.animate(
        [{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }],
        { duration: 200 },
      );
    }
    this.lastHealth = stats.hp;

    this.set('healthLabel', this.healthLabel, text.health);
    const seals = `${stats.hp}/${stats.maxHp}/${stats.shield}`;
    if (this.cache.get('seals') !== seals) {
      this.cache.set('seals', seals);
      this.hearts.replaceChildren(
        ...Array.from({ length: stats.maxHp }, (_, i) =>
          element('span', i < stats.hp ? 'seal' : 'seal empty', '♥')),
        ...Array.from({ length: stats.shield }, () => element('span', 'seal ward', '◆')),
      );
      this.hearts.setAttribute('aria-label',
        `${text.health} ${stats.hp}/${stats.maxHp}, ${text.shield} ${stats.shield}`);
    }

    this.set('waveLabel', this.waveLabel, text.wave);
    this.set('wave', this.wave, roman(view.stage));
    this.set('waveInfo', this.waveInfo, boss ? '' : text.waveOf(view.waveIndex, view.waveCount));
    this.set('score', this.score, `${text.score} ${view.score}`);
    this.bossBar.hidden = !boss || !view.inCombat || boss.death >= 0.6;
    if (boss) {
      this.bossFill.style.width = `${(boss.hp / boss.maxHp) * 100 * Math.min(1, boss.entrance * 1.4)}%`;
      this.set('bossName', this.bossName, boss.name[view.lang]);
      this.set('bossHp', this.bossHp, `${boss.hp} / ${boss.maxHp}`);
      this.set('letters', this.bossLetters, boss.weakLetters.map((c) => upper(c, view.lang)).join(' '));
      // Pankart kelimeleri örteceği için uyarı can çubuğunun altında durur.
      this.set('guard', this.bossGuard, boss.windup > 0 ? `➶ ${text.barrage}`
        : boss.guardKind && boss.guard > 0
          ? `${text.guard[boss.guardKind]} ${'◆'.repeat(boss.guard)}${'◇'.repeat(boss.maxGuard - boss.guard)}` : '');
      this.bossGuard.classList.toggle('warn', boss.windup > 0);
    }

    this.set('wpm', this.wpm, String(view.wpm));
    this.set('comboLabel', this.comboLabel, text.combo);
    this.set('combo', this.combo, `×${view.combo}`);
    if (view.combo > this.lastCombo) {
      this.comboBadge.animate(
        [{ transform: 'scale(1.18)' }, { transform: 'scale(1)' }],
        { duration: 180, easing: 'ease-out' },
      );
    } else if (view.combo === 0 && this.lastCombo >= 5) {
      this.comboBadge.animate(
        [{ transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'none' }],
        { duration: 220 },
      );
    }
    this.lastCombo = view.combo;
    this.comboBadge.classList.toggle('hot', view.combo >= 10 && view.combo < 25);
    this.comboBadge.classList.toggle('blaze', view.combo >= 25);

    this.updateCards(view);
    this.set('unlock', this.unlock, view.targetId === null ? '' : text.unlock);
  }

  /** Aktif kart etkileri ve yapı ilerlemesi. */
  private updateCards(view: GameView): void {
    const key = `${view.lang}|${view.owned.map((o) => o.card.id + o.stacks + o.upgraded).join()}|${view.relics.map((r) => r.id).join()}`;
    if (this.cache.get('cards') === key) return;
    this.cache.set('cards', key);
    const text = STRINGS[view.lang];
    const synergies = BUILDS.filter((build) => view.builds[build] > 0).map((build) => {
      const count = view.builds[build];
      const tiers = SYNERGIES.filter((s) => s.build === build);
      const active = tiers.filter((s) => count >= s.need);
      const goal = tiers.find((s) => count < s.need)?.need ?? count;
      const chip = element('span', active.length ? 'chip build-chip on' : 'chip build-chip',
        `✦ ${text.build[build]} ${count}/${goal}`);
      chip.title = (active.length ? active : tiers.slice(0, 1)).map((s) => s.description[view.lang]).join(' ');
      return chip;
    });
    const cards = view.owned.map((o) => {
      const chip = element('span', `chip type-${o.card.type}`,
        o.card.name[view.lang] + (o.stacks > 1 ? ` ×${o.stacks}` : ''));
      chip.title = o.card.description[view.lang];
      return chip;
    });
    const relics = view.relics.map((relic) => {
      const chip = element('span', 'chip relic-chip', `◈ ${relic.name[view.lang]}`);
      chip.title = relic.description[view.lang];
      return chip;
    });
    this.cards.replaceChildren(...synergies, ...cards, ...relics);
  }

  private set(key: string, node: HTMLElement, value: string): void {
    if (this.cache.get(key) === value) return;
    this.cache.set(key, value);
    node.textContent = value;
  }
}
