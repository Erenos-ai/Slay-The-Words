import { SYNERGIES } from '../core/Synergies';
import type { CardInfo, CardType, GameView } from '../core/Types';
import { button, element } from './dom';
import { STRINGS } from './strings';

const PICK_ANIMATION_MS = 420;

const ICONS: Record<CardType, string> = {
  offense: 'M4 2l11 11 2-2 2 2-2 2 3 3-2 2-3-3-2 2-2-2 2-2L2 4V2z',
  defense: 'M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z',
  utility: 'M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z',
};

/** Yelpaze şeklinde üç kartlık ödül destesi. */
export class CardFan {
  readonly root = element('div', 'fan');
  private readonly nodes: HTMLButtonElement[];
  private picked = false;

  constructor(
    view: GameView,
    private readonly canPick: () => boolean,
    private readonly choose: (index: number) => void,
    private readonly instant: boolean,
    cards: readonly CardInfo[],
  ) {
    const middle = (cards.length - 1) / 2;
    this.nodes = cards.map((card, i) => {
      const node = this.render(view, card, i);
      node.style.setProperty('--i', String(i));
      node.style.setProperty('--offset', String(i - middle));
      return node;
    });
    this.root.append(...this.nodes);
  }

  pick(index: number): void {
    const node = this.nodes[index];
    if (!node || this.picked || !this.canPick()) return;
    this.picked = true;
    for (const other of this.nodes) other.classList.add(other === node ? 'chosen' : 'discarded');
    window.setTimeout(() => this.choose(index), this.instant ? 0 : PICK_ANIMATION_MS);
  }

  move(step: number): void {
    const current = this.nodes.indexOf(document.activeElement as HTMLButtonElement);
    const start = current < 0 ? (step > 0 ? -1 : this.nodes.length) : current;
    this.nodes[(start + step + this.nodes.length) % this.nodes.length]?.focus();
  }

  private render(view: GameView, card: CardInfo, index: number): HTMLButtonElement {
    const text = STRINGS[view.lang];
    const node = button(`card ${card.rarity.toLowerCase()} type-${card.type}`, '', () => this.pick(index));

    const head = element('span', 'card-head');
    head.append(element('span', 'key', String(index + 1)), element('span', 'rarity', text.rarity[card.rarity]));
    const medal = element('span', 'medal');
    medal.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[card.type]}"/></svg>`;

    const stacks = view.owned.find((o) => o.card.id === card.id)?.stacks ?? 0;
    node.append(
      head,
      medal,
      element('strong', '', card.name[view.lang]),
      element('span', 'tags', `${text.type[card.type]} · ${text.build[card.build]}`),
      element('span', 'description', card.description[view.lang]),
      synergyLine(view, card, stacks === 0),
      element('span', 'stacks', text.owned(stacks, card.maxStacks)),
    );
    return node;
  }
}

/** Bu kartı almanın sinerjiye etkisi: sıradaki eşik ve bonusu. */
function synergyLine(view: GameView, card: CardInfo, isNew: boolean): HTMLElement {
  const text = STRINGS[view.lang];
  const owned = view.builds[card.build];
  const after = owned + (isNew ? 1 : 0);
  const tier = SYNERGIES.find((s) => s.build === card.build && s.need > owned);
  if (!tier) return element('span', 'synergy', text.complete);
  const unlocks = after >= tier.need;
  const label = unlocks ? text.unlocks : text.next(after, tier.need);
  return element('span', unlocks ? 'synergy ready' : 'synergy', `${label} ${tier.description[view.lang]}`);
}
