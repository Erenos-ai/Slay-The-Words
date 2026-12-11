// Haritanın görünümü. Yalnızca Run'daki mantıksal veriyi çizer; kural içermez.
import { BOSSES } from '../core/bosses';
import { MAP_CONFIG } from '../core/map/config';
import type { MapNode } from '../core/map/types';
import type { Run } from '../core/run/Run';
import type { Lang } from '../core/Types';
import { button, element } from './dom';
import { nodeIcon } from './icons';
import { STRINGS } from './strings';

const ROW = 96;
const PAD = 92;
const ENTER_MS = 450;

export class MapScreen {
  readonly root = element('div', 'map-scroll');
  private current: HTMLElement | null = null;
  private entering = false;

  constructor(run: Run, lang: Lang, private readonly instant: boolean, onEnter: (id: string) => void) {
    const state = run.state;
    if (!state) return;
    const text = STRINGS[lang];
    const top = MAP_CONFIG.floors + 1;
    const height = top * ROW + PAD * 2;
    const y = (node: MapNode): number => PAD + (top - node.floor) * ROW;

    const area = element('div', 'map');
    area.style.height = `${height}px`;

    const done = new Set(state.path);
    const open = new Set(run.available);
    const walked = new Set(state.path.slice(1).map((id, i) => `${state.path[i]}>${id}`));
    const here = run.current;

    let lines = '';
    for (const from of state.map.nodes) {
      for (const id of from.next) {
        const to = run.node(id);
        const kind = walked.has(`${from.id}>${id}`) ? 'walked'
          : from.id === here.id && open.has(id) ? 'open'
            // Geçilen katların kullanılmayan yolları artık ulaşılamaz.
            : from.floor < here.floor ? 'dead' : 'locked';
        lines += `<line class="${kind}" x1="${from.x * 1000}" y1="${y(from)}" x2="${to.x * 1000}" y2="${y(to)}"/>`;
      }
    }
    area.innerHTML = `<svg class="map-lines" viewBox="0 0 1000 ${height}" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>`;

    for (const node of state.map.nodes) {
      const available = open.has(node.id);
      const status = node.id === here.id ? 'current'
        : done.has(node.id) ? 'done'
          : available ? 'available'
            : node.floor <= here.floor ? 'dead' : 'locked';
      const item = button(`node node-${node.type} ${status}`, '', () => this.choose(item, node.id, available, onEnter));
      item.dataset.key = node.id;
      item.style.left = `${node.x * 100}%`;
      item.style.top = `${y(node)}px`;
      if (!available) item.setAttribute('aria-disabled', 'true');

      const [name, description] = text.nodes[node.type];
      const title = node.type === 'boss' ? BOSSES[run.act.bossId].name[lang] : name;
      item.setAttribute('aria-label', `${title}. ${description}`);
      item.innerHTML = nodeIcon(node.type, run.act.theme.id);
      const tip = element('span', node.x > 0.7 ? 'tip left' : node.x < 0.3 ? 'tip right' : 'tip');
      tip.append(element('strong', '', title), element('span', '', description));
      item.append(tip);
      if (node.type === 'boss') item.append(element('span', 'boss-name', title));
      if (node.id === here.id) {
        item.append(element('span', 'marker', `✒ ${text.you}`));
        this.current = item;
      }
      area.append(item);
    }
    this.root.append(area);
  }

  /** DOM'a eklendikten sonra: mevcut konum alt üçte bire taşınır. */
  reveal(): void {
    const node = this.current;
    if (node) this.root.scrollTop = node.offsetTop - this.root.clientHeight * 0.68;
    this.root.querySelector<HTMLElement>('.node.available')?.focus({ preventScroll: true });
  }

  private choose(item: HTMLElement, id: string, available: boolean, onEnter: (id: string) => void): void {
    if (!available || this.entering) return;
    this.entering = true;
    item.classList.add('entering');
    window.setTimeout(() => onEnter(id), this.instant ? 0 : ENTER_MS);
  }
}
