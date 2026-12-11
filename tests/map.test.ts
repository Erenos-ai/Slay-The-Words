import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAP_CONFIG } from '../src/core/map/config.ts';
import { generateMap, validateMap } from '../src/core/map/generate.ts';
import type { GameMap } from '../src/core/map/types.ts';

const maps: GameMap[] = Array.from({ length: 3000 }, (_, i) => generateMap(`T${i}`, 'library'));

function routeCount(map: GameMap): number {
  const ways = new Map<string, number>([['0-0', 1]]);
  for (const n of [...map.nodes].sort((a, b) => a.floor - b.floor)) {
    for (const id of n.next) ways.set(id, (ways.get(id) ?? 0) + (ways.get(n.id) ?? 0));
  }
  return ways.get(`${MAP_CONFIG.floors + 1}-0`) ?? 0;
}

test('bağlantılar geçerli, çıkmaz ve erişilemeyen düğüm yok', () => {
  for (const map of maps) assert.deepEqual(validateMap(map), [], map.seed);
});

test('aynı tohum aynı haritayı üretir, farklı tohumlar farklı', () => {
  assert.deepEqual(generateMap('ABC', 'library'), generateMap('ABC', 'library'));
  const shapes = new Set(maps.map((m) => JSON.stringify(m.nodes)));
  assert.equal(shapes.size, maps.length);
});

test('kat ve düğüm sayıları sınırlar içinde', () => {
  for (const map of maps) {
    for (let floor = 1; floor <= MAP_CONFIG.floors; floor++) {
      const count = map.nodes.filter((n) => n.floor === floor).length;
      assert.ok(count >= MAP_CONFIG.minNodes && count <= MAP_CONFIG.maxNodes, `${map.seed} kat ${floor}`);
    }
  }
});

test('birden fazla rota var', () => {
  for (const map of maps) assert.ok(routeCount(map) >= 4, `${map.seed}: ${routeCount(map)} rota`);
});

test('çizgiler kesişmez', () => {
  for (const map of maps) {
    const x = new Map(map.nodes.map((n) => [n.id, n.x]));
    for (let floor = 0; floor <= MAP_CONFIG.floors; floor++) {
      const edges = map.nodes.filter((n) => n.floor === floor)
        .flatMap((n) => n.next.map((id) => [n.x, x.get(id) ?? 0] as const));
      for (const [a, b] of edges) {
        for (const [c, d] of edges) assert.ok(!(a < c && b > d), `${map.seed} kat ${floor}`);
      }
    }
  }
});

test('özel düğüm kuralları', () => {
  for (const map of maps) {
    const count = (type: string): number => map.nodes.filter((n) => n.type === type).length;
    assert.equal(count('boss'), 1);
    assert.equal(count('treasure'), 1);
    for (const [type, min] of Object.entries(MAP_CONFIG.guaranteed)) {
      assert.ok(count(type) >= min, `${map.seed}: ${type} ${count(type)}`);
    }
    for (const n of map.nodes) {
      if (n.floor === MAP_CONFIG.floors) assert.equal(n.type, 'rest');
      if (n.floor === 1) assert.equal(n.type, 'combat');
      if (n.type === 'elite') assert.ok(n.floor >= MAP_CONFIG.minFloor.elite);
    }
  }
});
