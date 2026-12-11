// Harita düğüm ikonları (24×24 SVG yolları). Savaş düğümlerinin simgesi Act'e göre değişir.
import type { NodeType } from '../core/map/types';
import type { ThemeId } from '../core/Types';

const PATHS: Record<NodeType, string> = {
  start: 'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z',
  combat: 'M4 2l11 11 2-2 2 2-2 2 3 3-2 2-3-3-2 2-2-2 2-2L2 4V2z',
  elite: 'M3 2l4 3a9 9 0 0 1 10 0l4-3-1 7a8 8 0 0 1-4 9v4h-2v-2h-1v2h-2v-2h-1v2H8v-4a8 8 0 0 1-4-9zm6 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm6 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  rest: 'M12 2c1 4 6 5 6 10a6 6 0 0 1-12 0c0-2 1-3 2-4 0 2 1 3 2 3-1-3 0-6 2-9zM3 19l18 3v-2L3 17zm18-2L3 20v2l18-3z',
  shop: 'M9 3h6l-2 4c4 2 7 6 7 9 0 4-3 6-8 6s-8-2-8-6c0-3 3-7 7-9zm2 8v1c-3 1-3 4 0 4h2c1 0 1 1 0 1H9v2h2v1h2v-1c3-1 3-4 0-4h-2c-1 0-1-1 0-1h4v-2h-2v-1z',
  event: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1 14h2.5v2.5H11zm1-11c5 0 5 5 2 7-1 1-1 1-1 2h-2c0-3 3-3 3-5s-4-2-4 1H7.5C7.500 7 9 5 12 5z',
  treasure: 'M5 4h14l3 5v3H2V9zM2 14h8v3h4v-3h8v7H2z',
  boss: 'M2 6l5 4 5-8 5 8 5-4-2 12H4zm2 14h16v2H4z',
};

const THEMED: Record<ThemeId, Partial<Record<NodeType, string>>> = {
  fortress: {},
  wilds: {
    // Yay ve ok; geyik boynuzlu avcı.
    combat: 'M5 2c9 2 15 8 17 17l-2 .5C18 12 12 6 4.500 4zM3 21l1-5 2 2 9-9-2-1 7-3-3 7-1-2-9 9 2 2z',
    boss: 'M3 2l2 5 3 1-1-5 2 1 1 6a5 5 0 0 1 4 0l1-6 2-1-1 5 3-1 2-5 1 6-4 4v4l-4 6h-4l-4-6v-4L2 8z',
  },
  dominion: {
    // Asa ve büyücü gözü.
    combat: 'M17 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 10l2 2L4 22l-2-2zM5 3l1 3 3 1-3 1-1 3-1-3-3-1 3-1z',
    elite: 'M12 1l11 20H1zm0 8c-3 0-5 2.500-6 4 1 1.500 3 4 6 4s5-2.500 6-4c-1-1.500-3-4-6-4zm0 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
    boss: 'M12 1l4 13 6 3v3H2v-3l6-3zm0 8l-1.500 3 1.500 3 1.500-3zM4 3l1 2 2 1-2 1-1 2-1-2-2-1 2-1z',
  },
};

export function nodeIcon(type: NodeType, theme: ThemeId): string {
  const path = THEMED[theme][type] ?? PATHS[type];
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${path}"/></svg>`;
}

export function speakerIcon(muted: boolean): string {
  const waves = muted ? '<path d="M16 9l6 6M22 9l-6 6"/>' : '<path d="M16 8.5a5 5 0 0 1 0 7M18.500 5.500a9 9 0 0 1 0 13"/>';
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="body" d="M3 9h4l6-5v16l-6-5H3z"/>${waves}</svg>`;
}
