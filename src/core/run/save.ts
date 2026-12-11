// Devam eden run'ın kaydı. Düz JSON; UI'dan bağımsız mantıksal veri.
import { validateMap } from '../map/generate';
import type { GameMap, Pending } from '../map/types';
import type { EngineSave } from '../Types';

const KEY = 'slay-the-words:run';
const VERSION = 2;

export interface RunState {
  seed: string;
  map: GameMap;
  /** Tamamlanan düğümler, geçiş sırasıyla; ilki başlangıçtır. */
  path: string[];
  pending: Pending | null;
  gold: number;
  seenEvents: string[];
  engine: EngineSave;
}

export function saveRun(state: RunState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: VERSION, ...state }));
  } catch {
    // Depolama kapalıysa run yalnızca bu oturumda yaşar.
  }
}

export function clearRun(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Depolama kapalı.
  }
}

/** Bozuk, eski sürüm ya da tutarsız kayıt yok sayılır. */
export function loadRun(): RunState | null {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? 'null') as (RunState & { version: number }) | null;
    if (!data || data.version !== VERSION || validateMap(data.map).length) return null;
    const ids = new Set(data.map.nodes.map((n) => n.id));
    const { engine } = data;
    const sound = data.path.length > 0 && data.path.every((id) => ids.has(id))
      && Number.isFinite(data.gold) && Number.isFinite(engine.stage) && Number.isFinite(engine.hp) && engine.hp > 0
      && Array.isArray(engine.deck) && Array.isArray(engine.relics) && Array.isArray(engine.letters)
      && (!data.pending || ids.has(data.pending.nodeId));
    return sound ? data : null;
  } catch {
    return null;
  }
}
