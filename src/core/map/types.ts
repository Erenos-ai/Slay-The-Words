// Harita ve run veri modeli. UI'dan bağımsız, olduğu gibi kaydedilebilir (düz JSON).
import type { BossId } from '../bosses';
import type { Localized } from '../Types';

export type NodeType = 'start' | 'combat' | 'elite' | 'rest' | 'shop' | 'event' | 'treasure' | 'boss';

export interface MapNode {
  id: string;
  floor: number;
  /** Yatay konum, 0..1. */
  x: number;
  type: NodeType;
  /** Bir üst kattaki bağlı düğümler. */
  next: string[];
}

export interface GameMap {
  seed: string;
  actId: string;
  nodes: MapNode[];
}

export type CombatKind = 'normal' | 'elite' | 'boss';
/** Elit savaşlara özel kural. */
export type CombatModifier = 'swift' | 'tomes' | 'inkfog';

export interface CombatSpec {
  kind: CombatKind;
  /** Kaçıncı kat (harita). */
  stage: number;
  /** Haritadaki adım. */
  floor: number;
  /** Zorluk seviyesi: hız ve doğma aralığını belirler. */
  level: number;
  /** Dalga başına asker sayısı. */
  waves: number[];
  bossId: BossId | null;
  bossHp: number;
  modifier: CombatModifier | null;
}

export type ShopItemKind = 'card' | 'relic' | 'heal' | 'remove' | 'upgrade';

export interface ShopItem {
  key: string;
  kind: ShopItemKind;
  /** Kart veya relic kimliği. */
  ref: string | null;
  price: number;
  sold: boolean;
}

/** Oyuncunun içinde bulunduğu, henüz tamamlanmamış karşılaşma. */
export type Pending =
  | { kind: 'combat'; nodeId: string }
  | { kind: 'reward'; nodeId: string; cardIds: string[]; gold: number; relicId: string | null }
  | {
    kind: 'floorClear'; nodeId: string; cardIds: string[]; gold: number; relicId: string | null;
    score: number; bestCombo: number; words: number; accuracy: number;
  }
  | { kind: 'rest'; nodeId: string }
  | { kind: 'shop'; nodeId: string; items: ShopItem[] }
  | { kind: 'event'; nodeId: string; eventId: string; result: Localized[] | null }
  | { kind: 'treasure'; nodeId: string; gold: number; relicId: string | null; cardId: string | null };
