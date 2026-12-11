import { MAP_CONFIG } from './config.ts';
import { createRng, pickOne, randomInt, type Rng } from './rng.ts';
import type { GameMap, MapNode, NodeType } from './types.ts';

type Weighted = keyof typeof MAP_CONFIG.weights;
/** Aynı rotada art arda gelmemesi gereken türler. */
const NO_REPEAT: readonly NodeType[] = ['elite', 'rest', 'shop', 'treasure'];

/**
 * Katmanlı harita. Komşu katlar "merdiven" yöntemiyle bağlanır: her düğümün en az bir
 * girişi ve çıkışı olur, çizgiler kesişmez; bu yüzden çıkmaz yol oluşamaz.
 */
export function generateMap(seed: string, actId: string): GameMap {
  const rng = createRng(seed, actId, 'map');
  const { floors } = MAP_CONFIG;

  const layers: MapNode[][] = [[node(0, 0, 0.5, 'start')]];
  let previous = 0;
  for (let floor = 1; floor <= floors; floor++) {
    let count = randomInt(rng, MAP_CONFIG.minNodes, MAP_CONFIG.maxNodes);
    // Aynı sayı art arda gelirse bir kez daha çekilir; şekil tekdüzeleşmesin.
    if (count === previous) count = randomInt(rng, MAP_CONFIG.minNodes, MAP_CONFIG.maxNodes);
    previous = count;
    layers.push(Array.from({ length: count }, (_, i) => {
      const slot = (i + 0.5) / count;
      return node(floor, i, slot + (rng() - 0.5) * (0.4 / count), 'combat');
    }));
  }
  layers.push([node(floors + 1, 0, 0.5, 'boss')]);

  for (let floor = 0; floor < layers.length - 1; floor++) {
    connect(rng, layers[floor] ?? [], layers[floor + 1] ?? []);
  }

  const nodes = layers.flat();
  assignTypes(rng, nodes);
  return { seed, actId, nodes };
}

function node(floor: number, index: number, x: number, type: NodeType): MapNode {
  return { id: `${floor}-${index}`, floor, x, type, next: [] };
}

/** (0,0)'dan (m-1,n-1)'e tek yönlü yürüyüş; her adım bir bağlantıdır. */
function connect(rng: Rng, lower: MapNode[], upper: MapNode[]): void {
  let i = 0;
  let j = 0;
  const link = (): void => {
    const from = lower[i];
    const to = upper[j];
    if (from && to) from.next.push(to.id);
  };
  link();
  while (i < lower.length - 1 || j < upper.length - 1) {
    const canI = i < lower.length - 1;
    const canJ = j < upper.length - 1;
    if (canI && canJ && rng() < MAP_CONFIG.straightBias) {
      i++;
      j++;
    } else if (canI && (!canJ || rng() < 0.5)) i++;
    else j++;
    link();
  }
}

function assignTypes(rng: Rng, nodes: MapNode[]): void {
  const { floors, minFloor, treasureFloors, guaranteed } = MAP_CONFIG;
  const parents = new Map<string, MapNode[]>();
  for (const from of nodes) {
    for (const id of from.next) parents.set(id, [...(parents.get(id) ?? []), from]);
  }
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const allowed = (target: MapNode, type: Weighted): boolean => {
    if (type !== 'combat' && target.floor < minFloor[type]) return false;
    // Boss öncesi kat zaten dinlenme; bir altındaki kat dinlenme olamaz.
    if (type === 'rest' && target.floor === floors - 1) return false;
    if (!NO_REPEAT.includes(type)) return true;
    const neighbours = [...(parents.get(target.id) ?? []), ...target.next.map((id) => byId.get(id))];
    return neighbours.every((n) => n?.type !== type);
  };

  const treasureFloor = pickOne(rng, treasureFloors);
  const treasure = pickOne(rng, nodes.filter((n) => n.floor === treasureFloor));
  treasure.type = 'treasure';

  const open = nodes.filter((n) => n.floor > 1 && n.floor < floors && n !== treasure);
  for (const target of open) {
    const options = (Object.keys(MAP_CONFIG.weights) as Weighted[]).filter((t) => allowed(target, t));
    let roll = rng() * options.reduce((sum, t) => sum + MAP_CONFIG.weights[t], 0);
    target.type = options.find((t) => (roll -= MAP_CONFIG.weights[t]) <= 0) ?? 'combat';
  }
  for (const n of nodes) if (n.floor === floors) n.type = 'rest';

  for (const type of Object.keys(guaranteed) as (keyof typeof guaranteed)[]) {
    let missing = guaranteed[type] - open.filter((n) => n.type === type).length;
    while (missing > 0) {
      const candidates = open.filter((n) => n.type === 'combat' && allowed(n, type));
      if (!candidates.length) break;
      pickOne(rng, candidates).type = type;
      missing--;
    }
  }
}

/** Test ve kayıt doğrulaması için: haritadaki tüm kurallar; boş dizi = sorun yok. */
export function validateMap(map: GameMap): string[] {
  const problems: string[] = [];
  const byId = new Map(map.nodes.map((n) => [n.id, n]));
  const start = map.nodes.find((n) => n.type === 'start');
  const boss = map.nodes.find((n) => n.type === 'boss');
  if (!start || !boss) return ['başlangıç veya boss yok'];

  const entered = new Set<string>();
  for (const n of map.nodes) {
    if (n !== boss && n.next.length === 0) problems.push(`${n.id}: çıkış yok`);
    for (const id of n.next) {
      const to = byId.get(id);
      if (!to) problems.push(`${n.id}: olmayan düğüme bağlı ${id}`);
      else if (to.floor !== n.floor + 1) problems.push(`${n.id}: kat atlayan bağlantı ${id}`);
      entered.add(id);
    }
  }
  for (const n of map.nodes) if (n !== start && !entered.has(n.id)) problems.push(`${n.id}: giriş yok`);

  const reached = new Set<string>([start.id]);
  for (const n of [...map.nodes].sort((a, b) => a.floor - b.floor)) {
    if (reached.has(n.id)) n.next.forEach((id) => reached.add(id));
  }
  if (reached.size !== map.nodes.length) problems.push('erişilemeyen düğüm var');
  return problems;
}
