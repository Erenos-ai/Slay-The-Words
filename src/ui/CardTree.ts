// Kart Ağacı: destedeki kartları ve sinerjileri dallar halinde gösterir. Salt görünüm; satın alma yoktur.
import { CARDS } from '../core/Cards';
import { BALANCE } from '../core/map/config';
import { BUILDS, SYNERGIES } from '../core/Synergies';
import type { Build, Card, DeckCard, Lang, Rarity, Synergy } from '../core/Types';
import { UPGRADES } from '../core/Upgrades';
import { button, element } from './dom';
import { STRINGS } from './strings';

const WIDTH = 1200;
const HEIGHT = 940;
const ROOT = { x: WIDTH / 2, y: 892 };
const BRANCH_Y = 800;
/** Kartların dal üzerindeki yükseklikleri (alttan üste) ve sinerji mühürleri. */
const CARD_Y = [712, 632, 462, 382, 302, 222];
const SEAL_Y: Record<number, number> = { 2: 547, 3: 110 };
const SIDE = 80;
const RARITY_ORDER: Record<Rarity, number> = { COMMON: 0, RARE: 1, CURSED: 2 };
const ZOOM = { min: 0.45, max: 1.5, step: 0.15 };

/** 24×24 çizgi ikonlar. */
const ICONS: Record<string, string> = {
  armor: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM12 8v7M8.5 11.5h7',
  slow: 'M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9',
  nanobot: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11zM12 11v6M9 14h6',
  amplifier: 'M12 20V5M6 11l6-6 6 6M5 20h14',
  headstart: 'M5 5l7 7-7 7M13 5l7 7-7 7',
  shield: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM12 7l3 5-3 5-3-5z',
  buffer: 'M6 3h9l4 4v14H6zM15 3v4h4M9 15c2-3 4 3 7 0',
  chain: 'M10 14l4-4M8 11L5 14a3.5 3.5 0 0 0 5 5l3-3M16 13l3-3a3.5 3.5 0 0 0-5-5l-3 3',
  chrono: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4l3 2M9 2h6',
  repulse: 'M5 12h8M13 8l4 4-4 4M19 5c3 4 3 10 0 14M2 9v6',
  overclock: 'M13 2L5 13h6l-2 9 9-12h-6z',
  glass: 'M12 3l7 8-7 10-7-10zM12 3l-2 8 4 3-2 7M5 11h5',
  blood: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11zM9 15a3 3 0 0 0 3 3',
  fog: 'M4 8h11M7 12h13M3 16h10M16 16h4M18 8h2',
  sprint: 'M20 4C12 5 7 10 6 18l-2 2M20 4c0 8-5 12-12 12M10 12h6M3 8h4M2 12h3',
  tailwind: 'M3 9h11a3 3 0 1 0-3-3M3 13h16a3 3 0 1 1-3 3M3 17h7',
  precision: 'M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 2v6M12 16v6M2 12h6M16 12h6',
  seal: 'M12 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM9 14l-2 7 5-3 5 3-2-7M9.5 9l2 2 3-4',
  metronome: 'M9 3h6l4 18H5zM12 17l5-11M8 15h8',
  momentum: 'M12 12a2 2 0 1 1 2 2 4 4 0 1 1 1-6.500 7 7 0 1 1-10 3.500',
  speed: 'M13 2L5 13h6l-2 9 9-12h-6z',
  accuracy: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  combo: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-4 3-5 0 2 1 3 2 3-1-4 0-6 1-9z',
  survival: 'M12 20C6 16 3 12 3 8.5a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1c0 3.500-3 7.500-9 11.500z',
  root: 'M20 4C11 5 6 11 5 19M20 4c1 8-5 13-13 12M5 19l-2 2M9 13h7',
};

type NodeState = 'unlocked' | 'available' | 'locked';

interface NodeSpec {
  id: string;
  shape: string;
  icon: string;
  state: NodeState;
  x: number;
  y: number;
  label: string;
  badge: string;
  /** Açıklama panelinin satırları: [sınıf, metin]. */
  info: [string, string][];
}

export interface CardTreeOptions {
  lang: Lang;
  deck: readonly DeckCard[];
  /** Daha önce açık gösterilen düğümler; yeni açılanlara efekt oynatılır. Güncellenir. */
  seen: Set<string>;
  onBack(): void;
}

const svg = (path: string): string => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;

export class CardTree {
  readonly root = element('div', 'tree-view');
  private readonly scroller = element('div', 'tree-scroll');
  private readonly sizer = element('div', 'tree-sizer');
  private readonly canvas = element('div', 'tree-canvas');
  private readonly tip = element('div', 'tree-tip');
  private zoom = 1;

  constructor(private readonly options: CardTreeOptions) {
    const text = STRINGS[options.lang];
    const owned = new Map<string, { stacks: number; upgraded: number }>();
    for (const entry of options.deck) {
      const record = owned.get(entry.id) ?? { stacks: 0, upgraded: 0 };
      record.stacks++;
      if (entry.upgraded) record.upgraded++;
      owned.set(entry.id, record);
    }

    const nodes: NodeSpec[] = [];
    const links: string[] = [];
    BUILDS.forEach((build, i) => this.branch(build, 150 + i * 300, owned, nodes, links));

    this.canvas.innerHTML = `<svg class="tree-lines" viewBox="0 0 ${WIDTH} ${HEIGHT}" aria-hidden="true">${runes()}${links.join('')}</svg>`;
    const emblem = element('div', 'tree-root');
    emblem.innerHTML = svg(ICONS.root!);
    emblem.style.left = `${ROOT.x}px`;
    emblem.style.top = `${ROOT.y}px`;
    this.canvas.append(emblem, ...nodes.map((node) => this.render(node)));
    options.seen.clear();
    for (const node of nodes) if (node.state === 'unlocked') options.seen.add(node.id);

    const header = element('div', 'tree-header');
    const legend = element('div', 'tree-legend');
    for (const state of ['unlocked', 'available', 'locked'] as const) {
      legend.append(element('span', `key-${state}`, text.treeStates[state]));
    }
    const tools = element('div', 'tree-tools');
    const tool = (key: string, label: string, name: string, onClick: () => void): HTMLButtonElement => {
      const node = button('btn secondary small', label, onClick);
      node.dataset.key = key;
      node.title = name;
      node.setAttribute('aria-label', name);
      return node;
    };
    tools.append(
      tool('zoomOut', '−', text.zoomOut, () => this.setZoom(this.zoom - ZOOM.step)),
      tool('zoomFit', '⤢', text.zoomFit, () => this.fit()),
      tool('zoomIn', '+', text.zoomIn, () => this.setZoom(this.zoom + ZOOM.step)),
      tool('back', text.back, text.back, () => options.onBack()),
    );
    header.append(element('h2', '', text.tree), legend, tools);

    this.sizer.append(this.canvas);
    this.scroller.append(this.sizer);
    this.tip.hidden = true;
    this.root.append(header, this.scroller, element('p', 'map-hint', text.treeHint), this.tip);
    this.bindPanning();
  }

  /** DOM'a eklendikten sonra çağrılır: ağaç genişliğe sığdırılır, kök görünür. */
  reveal(): void {
    this.fit();
    this.scroller.scrollTop = this.scroller.scrollHeight;
  }

  private fit(): void {
    // Dar ekranda okunurluk için çok küçültülmez; kalan kısım kaydırılır.
    this.setZoom(Math.max(0.6, Math.min(1, this.scroller.clientWidth / WIDTH)));
  }

  private setZoom(value: number): void {
    const { scroller } = this;
    const next = Math.min(ZOOM.max, Math.max(ZOOM.min, value));
    const centreX = (scroller.scrollLeft + scroller.clientWidth / 2) / this.zoom;
    const centreY = (scroller.scrollTop + scroller.clientHeight / 2) / this.zoom;
    this.zoom = next;
    this.canvas.style.transform = `scale(${next})`;
    this.sizer.style.width = `${WIDTH * next}px`;
    this.sizer.style.height = `${HEIGHT * next}px`;
    scroller.scrollLeft = centreX * next - scroller.clientWidth / 2;
    scroller.scrollTop = centreY * next - scroller.clientHeight / 2;
    this.tip.hidden = true;
  }

  /** Ctrl + tekerlek yakınlaştırır; boş alandan sürüklemek kaydırır. */
  private bindPanning(): void {
    const { scroller } = this;
    scroller.addEventListener('wheel', (event) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      this.setZoom(this.zoom - Math.sign(event.deltaY) * ZOOM.step);
    }, { passive: false });
    scroller.addEventListener('scroll', () => { this.tip.hidden = true; });
    let from: { x: number; y: number } | null = null;
    scroller.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'mouse' || (event.target as HTMLElement).closest('button')) return;
      from = { x: event.clientX + scroller.scrollLeft, y: event.clientY + scroller.scrollTop };
      scroller.setPointerCapture(event.pointerId);
    });
    scroller.addEventListener('pointermove', (event) => {
      if (!from) return;
      scroller.scrollLeft = from.x - event.clientX;
      scroller.scrollTop = from.y - event.clientY;
    });
    scroller.addEventListener('pointerup', () => { from = null; });
    scroller.addEventListener('pointercancel', () => { from = null; });
  }

  private branch(
    build: Build, x: number, owned: Map<string, { stacks: number; upgraded: number }>,
    nodes: NodeSpec[], links: string[],
  ): void {
    const { lang } = this.options;
    const text = STRINGS[lang];
    const cards = CARDS.filter((c) => c.build === build)
      .sort((a, b) => RARITY_ORDER[a.rarity] - RARITY_ORDER[b.rarity]);
    const count = cards.filter((c) => owned.has(c.id)).length;
    const started = count > 0;

    links.push(link(ROOT.x, ROOT.y, x, BRANCH_Y, started, 'trunk'));
    // Gövde: mühürler arasından hafif kıvrılarak yükselir.
    const spine = [BRANCH_Y, ...CARD_Y.slice(0, 2), SEAL_Y[2]!, ...CARD_Y.slice(2), SEAL_Y[3]!];
    spine.slice(1).forEach((y, i) => {
      const below = spine[i]!;
      const lit = started && (y >= SEAL_Y[2]! ? true : y >= SEAL_Y[3]! && count >= 2);
      links.push(link(x, below, x, y, lit, 'trunk', i % 2 ? 22 : -22));
    });

    nodes.push({
      id: `branch-${build}`, shape: 'emblem', icon: build, x, y: BRANCH_Y,
      state: started ? 'unlocked' : 'available', label: text.build[build], badge: `${count}/${cards.length}`,
      info: [['title', text.build[build]], ['line', text.branchInfo(count, cards.length)]],
    });

    cards.forEach((card, i) => {
      const side = i % 2 ? SIDE : -SIDE;
      const y = CARD_Y[i] ?? CARD_Y.at(-1)!;
      const node = this.cardNode(card, owned.get(card.id), started, x + side, y);
      links.push(link(x, y + 26, x + side, y, node.state === 'unlocked', 'twig'));
      nodes.push(node);
    });

    for (const synergy of SYNERGIES.filter((s) => s.build === build)) {
      nodes.push(this.sealNode(synergy, count, x));
    }
  }

  private cardNode(
    card: Card, record: { stacks: number; upgraded: number } | undefined,
    started: boolean, x: number, y: number,
  ): NodeSpec {
    const { lang } = this.options;
    const text = STRINGS[lang];
    const state: NodeState = record ? 'unlocked' : started ? 'available' : 'locked';
    const info: [string, string][] = [
      ['title', card.name[lang]],
      ['tags', `${text.rarity[card.rarity]} · ${text.type[card.type]} · ${text.build[card.build]}`],
      ['line', card.description[lang]],
      ['cost', text.treeCost(BALANCE.shop.price[card.rarity])],
      ['line', text.owned(record?.stacks ?? 0, card.maxStacks)],
    ];
    const upgrade = UPGRADES[card.id];
    if (upgrade) {
      info.push([record?.upgraded ? 'upgrade on' : 'upgrade', `＋ ${upgrade.description[lang]}`]);
    }
    info.push([`state ${state}`, text.treeStates[state]]);
    return {
      id: card.id, shape: card.rarity.toLowerCase(), icon: card.id, state, x, y, label: card.name[lang],
      badge: record ? `${record.stacks}/${card.maxStacks}${record.upgraded ? ' +' : ''}` : '',
      info,
    };
  }

  private sealNode(synergy: Synergy, count: number, x: number): NodeSpec {
    const { lang } = this.options;
    const text = STRINGS[lang];
    const state: NodeState = count >= synergy.need ? 'unlocked' : count === synergy.need - 1 ? 'available' : 'locked';
    const name = text.synergy(text.build[synergy.build], synergy.need);
    return {
      id: `${synergy.build}-${synergy.need}`, shape: 'synergy', icon: synergy.build,
      state, x, y: SEAL_Y[synergy.need] ?? 110, label: name, badge: `${Math.min(count, synergy.need)}/${synergy.need}`,
      info: [
        ['title', name], ['line', synergy.description[lang]],
        ['cost', text.sealNeed(synergy.need)], [`state ${state}`, text.treeStates[state]],
      ],
    };
  }

  private render(spec: NodeSpec): HTMLElement {
    const fresh = spec.state === 'unlocked' && !spec.id.startsWith('branch-') && !this.options.seen.has(spec.id);
    const node = button(`rune ${spec.shape} ${spec.state}${fresh ? ' burst' : ''}`, '', () => this.show(node, spec));
    node.dataset.key = spec.id;
    node.style.left = `${spec.x}px`;
    node.style.top = `${spec.y}px`;
    node.setAttribute('aria-label', spec.info.map(([, line]) => line).join('. '));
    const frame = element('span', 'frame');
    const core = element('span', 'core');
    core.innerHTML = svg(ICONS[spec.icon] ?? ICONS.root!);
    frame.append(core);
    node.append(frame, element('span', 'rune-label', spec.label));
    if (spec.badge) node.append(element('span', 'rune-badge', spec.badge));
    node.addEventListener('pointerenter', () => this.show(node, spec));
    node.addEventListener('focus', () => {
      node.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      // Kaydırma olayı paneli gizler; konum yerleştikten sonra gösterilir.
      window.setTimeout(() => { if (document.activeElement === node) this.show(node, spec); }, 60);
    });
    node.addEventListener('pointerleave', () => { this.tip.hidden = true; });
    node.addEventListener('blur', () => { this.tip.hidden = true; });
    return node;
  }

  private show(node: HTMLElement, spec: NodeSpec): void {
    this.tip.replaceChildren(...spec.info.map(([className, line]) => element('span', className, line)));
    this.tip.hidden = false;
    const host = this.root.getBoundingClientRect();
    const rect = node.getBoundingClientRect();
    // Arayüz ölçeklenmiş olabilir: ekran pikseli yerel piksele çevrilir.
    const ratio = host.width / Math.max(1, this.root.offsetWidth);
    const right = rect.right - host.left + 12;
    const left = right + this.tip.offsetWidth * ratio > host.width
      ? rect.left - host.left - this.tip.offsetWidth * ratio - 12 : right;
    const top = Math.min(rect.top - host.top, host.height - this.tip.offsetHeight * ratio - 8);
    this.tip.style.left = `${Math.max(4, left) / ratio}px`;
    this.tip.style.top = `${Math.max(4, top) / ratio}px`;
  }
}

/** İşlenmiş metal görünümlü kıvrımlı bağlantı: koyu yuva + parlak damar. */
function link(
  x1: number, y1: number, x2: number, y2: number, lit: boolean, kind: 'trunk' | 'twig', bend = 0,
): string {
  const mid = (y1 + y2) / 2;
  const d = kind === 'twig'
    ? `M${x1} ${y1}C${x1} ${y2 + 6} ${(x1 + x2) / 2} ${y2 + 22} ${x2} ${y2}`
    : `M${x1} ${y1}C${x1 + bend} ${mid} ${x2 + bend} ${mid} ${x2} ${y2}`;
  const state = lit ? ' lit' : '';
  return `<path class="groove ${kind}" d="${d}"/><path class="vein ${kind}${state}" d="${d}"/>`;
}

/** Arka plandaki soluk rün süslemeleri. */
function runes(): string {
  const glyphs = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒ';
  let result = '';
  for (let i = 0; i < 18; i++) {
    const x = 40 + ((i * 397) % 1120);
    const y = 60 + ((i * 263) % 800);
    result += `<text class="glyph" x="${x}" y="${y}">${glyphs.charAt(i)}</text>`;
  }
  return `<circle class="halo" cx="${ROOT.x}" cy="${ROOT.y}" r="70"/><circle class="halo" cx="${ROOT.x}" cy="${ROOT.y}" r="86"/>${result}`;
}
