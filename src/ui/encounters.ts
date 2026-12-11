// Harita dışı karşılaşma ekranları ve run üst bilgi paneli. Kurallar core/run'dadır.
import { CARDS } from '../core/Cards';
import { BALANCE, MAP_CONFIG } from '../core/map/config';
import type { Pending, ShopItem } from '../core/map/types';
import { RELICS } from '../core/Relics';
import { roman } from '../core/run/acts';
import type { Run } from '../core/run/Run';
import { UPGRADES } from '../core/Upgrades';
import type { DeckCard, GameView, Lang } from '../core/Types';
import { button, element } from './dom';
import { STRINGS } from './strings';

export type Picker = 'upgrade' | 'remove';

export interface EncounterContext {
  run: Run;
  view: GameView;
  lang: Lang;
  /** Kart seçici açar; seçim yapılınca `done` çağrılır. */
  pickCard(purpose: Picker, done: (index: number) => void): void;
}

const keyed = (key: string, className: string, label: string, onClick: () => void): HTMLButtonElement => {
  const node = button(className, label, onClick);
  node.dataset.key = key;
  return node;
};

/** Haritada ve karşılaşmalarda üstte duran özet. */
export function runBar(
  context: EncounterContext, openDeck: () => void, openTree: () => void, pause: () => void,
): HTMLElement {
  const { run, view, lang } = context;
  const text = STRINGS[lang];
  const state = run.state;
  const total = MAP_CONFIG.floors + 1;
  const floor = run.current.floor;
  const section = run.act.sections[Math.min(2, Math.floor((Math.max(0, floor - 1) / total) * 3))];

  const bar = element('header', 'run-bar');
  const title = element('div', 'run-title');
  title.append(
    element('strong', '', `Act ${roman(run.act.number)} — ${run.act.name[lang]}`),
    element('span', '', `Act ${view.stage}/${run.stageCount} · ${section?.[lang] ?? ''} · ${text.floor(floor, total)}`),
  );
  const track = element('div', 'progress');
  track.setAttribute('aria-label', `${text.floorLabel} ${floor}/${total}`);
  const fill = element('i');
  fill.style.width = `${(floor / total) * 100}%`;
  track.append(fill);
  title.append(track);

  const stat = (className: string, label: string, value: string): HTMLElement => {
    const node = element('div', `stat ${className}`);
    node.append(element('span', '', label), element('strong', '', value));
    return node;
  };
  const stats = element('div', 'run-stats');
  stats.append(
    stat('hp', text.health, `♥ ${view.stats.hp}/${view.stats.maxHp}${view.stats.shield ? ` ◆${view.stats.shield}` : ''}`),
    stat('gold', text.gold, `● ${state?.gold ?? 0}`),
    stat('', text.score, String(view.score)),
    keyed('deck', 'btn secondary small', `${text.deck} ${state?.engine.deck.length ?? 0} · ◈ ${view.relics.length}`, openDeck),
    keyed('tree', 'btn secondary small', text.tree, openTree),
    keyed('pause', 'btn secondary small', '❚❚', pause),
  );
  stats.lastElementChild?.setAttribute('aria-label', text.pause);
  bar.append(title, stats);
  return bar;
}

function cardTile(
  entry: DeckCard, lang: Lang, onClick?: () => void, disabled = false,
): HTMLElement {
  const card = CARDS.find((c) => c.id === entry.id)!;
  const node = onClick ? button('tile', '', onClick) : element('div', 'tile');
  node.classList.add(card.rarity.toLowerCase());
  if (node instanceof HTMLButtonElement) node.disabled = disabled;
  node.append(
    element('strong', '', card.name[lang] + (entry.upgraded ? ' +' : '')),
    element('span', '', card.description[lang]),
  );
  const upgrade = UPGRADES[entry.id];
  if (upgrade) node.append(element('em', entry.upgraded ? 'on' : '', `＋ ${upgrade.description[lang]}`));
  return node;
}

function panel(title: string, className = ''): HTMLElement {
  const node = element('div', `panel ${className}`.trim());
  node.append(element('h2', '', title));
  return node;
}

export function deckPanel(view: GameView, deck: readonly DeckCard[], lang: Lang, close: () => void): HTMLElement {
  const text = STRINGS[lang];
  const node = panel(text.deck, 'wide');
  if (!deck.length) node.append(element('p', '', text.emptyDeck));
  const grid = element('div', 'tiles');
  for (const entry of deck) grid.append(cardTile(entry, lang));
  node.append(grid);
  if (view.relics.length) {
    node.append(element('h3', '', text.relics));
    const relics = element('div', 'tiles');
    for (const relic of view.relics) {
      const tile = element('div', 'tile relic');
      tile.append(element('strong', '', `◈ ${relic.name[lang]}`), element('span', '', relic.description[lang]));
      relics.append(tile);
    }
    node.append(relics);
  }
  node.append(keyed('back', 'btn secondary', text.back, close));
  return node;
}

export function pickerPanel(
  deck: readonly DeckCard[], purpose: Picker, lang: Lang, pick: (index: number) => void, cancel: () => void,
): HTMLElement {
  const text = STRINGS[lang];
  const node = panel(purpose === 'upgrade' ? text.pickUpgrade : text.pickRemove, 'wide');
  const grid = element('div', 'tiles');
  deck.forEach((entry, i) => {
    grid.append(cardTile(entry, lang, () => pick(i), purpose === 'upgrade' && entry.upgraded));
  });
  node.append(grid, keyed('back', 'btn secondary', text.cancel, cancel));
  return node;
}

export function restPanel(context: EncounterContext): HTMLElement {
  const { run, lang } = context;
  const text = STRINGS[lang];
  const deck = run.state?.engine.deck ?? [];
  const node = panel(text.nodes.rest[0]);
  node.append(element('p', '', `${text.nodes.rest[1]} ${text.restHint}`));
  const list = element('div', 'stack');
  const upgrade = keyed('upgrade', 'btn secondary', text.restUpgrade,
    () => context.pickCard('upgrade', (i) => run.rest('upgrade', i)));
  upgrade.disabled = !deck.some((c) => !c.upgraded);
  const remove = keyed('remove', 'btn secondary', text.restRemove,
    () => context.pickCard('remove', (i) => run.rest('remove', i)));
  remove.disabled = !deck.length;
  list.append(
    keyed('heal', 'btn', text.restHeal(Math.ceil(run.maxHp * BALANCE.restHeal)), () => run.rest('heal')),
    upgrade, remove,
  );
  node.append(list);
  return node;
}

export function shopPanel(context: EncounterContext, items: readonly ShopItem[]): HTMLElement {
  const { run, view, lang } = context;
  const text = STRINGS[lang];
  const deck = run.state?.engine.deck ?? [];
  const gold = run.state?.gold ?? 0;
  const node = panel(text.nodes.shop[0], 'wide');
  const grid = element('div', 'tiles');
  for (const item of items) {
    let name = text.kinds[item.kind];
    let detail = '';
    let rarity = '';
    if (item.kind === 'card') {
      const card = CARDS.find((c) => c.id === item.ref)!;
      name = card.name[lang];
      detail = card.description[lang];
      rarity = card.rarity.toLowerCase();
    } else if (item.kind === 'relic') {
      const relic = RELICS.find((r) => r.id === item.ref)!;
      name = `◈ ${relic.name[lang]}`;
      detail = relic.description[lang];
    } else if (item.kind === 'heal') detail = text.heal(BALANCE.shop.heal.amount);

    const blocked = item.sold || gold < item.price
      || (item.kind === 'heal' && view.stats.hp >= view.stats.maxHp)
      || (item.kind === 'remove' && !deck.length)
      || (item.kind === 'upgrade' && !deck.some((c) => !c.upgraded));
    const tile = keyed(item.key, `tile ${rarity}`, '', () => {
      if (item.kind === 'remove' || item.kind === 'upgrade') {
        context.pickCard(item.kind, (i) => { run.buy(item.key, i); });
      } else run.buy(item.key);
    });
    tile.disabled = blocked;
    tile.append(
      element('small', '', text.kinds[item.kind]),
      element('strong', '', name),
      element('span', '', detail),
      element('em', gold < item.price && !item.sold ? 'price poor' : 'price',
        item.sold ? text.sold : `● ${text.price(item.price)}`),
    );
    grid.append(tile);
  }
  node.append(grid, keyed('leave', 'btn', text.leave, () => run.leave()));
  return node;
}

export function eventPanel(context: EncounterContext, pending: Extract<Pending, { kind: 'event' }>): HTMLElement {
  const { run, lang } = context;
  const text = STRINGS[lang];
  const event = run.event(pending.eventId);
  const node = panel(event.title[lang]);
  node.append(element('p', 'story', event.story[lang]));
  const list = element('div', 'stack choices');
  if (pending.result) {
    for (const line of pending.result) list.append(element('p', 'outcome', line[lang]));
    list.append(keyed('leave', 'btn', text.continue, () => run.leave()));
  } else {
    event.choices.forEach((choice, i) => {
      const option = keyed(`choice${i}`, 'btn secondary option', choice.label[lang], () => run.chooseEvent(i));
      option.disabled = !run.canChoose(choice);
      if (option.disabled) option.title = text.unavailable;
      list.append(option);
    });
  }
  node.append(list);
  return node;
}

export function treasurePanel(context: EncounterContext, pending: Extract<Pending, { kind: 'treasure' }>): HTMLElement {
  const { run, lang } = context;
  const text = STRINGS[lang];
  const node = panel(text.nodes.treasure[0], 'wide');
  node.append(element('p', 'loot', `● ${text.goldGain(pending.gold)}`));
  const grid = element('div', 'tiles');
  const relic = RELICS.find((r) => r.id === pending.relicId);
  if (relic) {
    const tile = element('div', 'tile relic');
    tile.append(element('strong', '', `◈ ${relic.name[lang]}`), element('span', '', relic.description[lang]));
    grid.append(tile);
  }
  if (pending.cardId) grid.append(cardTile({ id: pending.cardId, upgraded: false }, lang));
  node.append(grid, keyed('leave', 'btn', text.takeAll, () => run.leave()));
  return node;
}
