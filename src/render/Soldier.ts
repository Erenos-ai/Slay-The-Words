// Kelimeyi taşıyan askerler: tamamen vektörel, harici görsel yok. Sola (savunma hattına) bakar.
import type { ThemeId, UnitKind } from '../core/Types';
import { COLORS } from './theme';

interface Look {
  armor: string;
  trim: string;
  cloth: string;
}

type Weapon = 'spear' | 'sword' | 'dagger' | 'bow' | 'staff';
type Headgear = 'helmet' | 'hood' | 'wizard';
type Shield = 'none' | 'buckler' | 'tower' | 'quiver' | 'rune';

interface Outfit {
  weapon: Weapon;
  head: Headgear;
  guard: Shield;
}

/** Her Act'in askerleri: tür (oynanış) aynı kalır, silah ve renkler değişir. */
const OUTFITS: Record<ThemeId, Record<UnitKind, Outfit>> = {
  // Kılıçlı askerler, zırhlı piyadeler, kalkanlı muhafızlar.
  fortress: {
    infantry: { weapon: 'sword', head: 'helmet', guard: 'buckler' },
    fast: { weapon: 'dagger', head: 'helmet', guard: 'none' },
    armored: { weapon: 'spear', head: 'helmet', guard: 'tower' },
    elite: { weapon: 'sword', head: 'helmet', guard: 'tower' },
    herald: { weapon: 'spear', head: 'hood', guard: 'none' },
  },
  // Okçular, hızlı izciler, uzun menzilliler.
  wilds: {
    infantry: { weapon: 'bow', head: 'hood', guard: 'quiver' },
    fast: { weapon: 'dagger', head: 'hood', guard: 'none' },
    armored: { weapon: 'spear', head: 'hood', guard: 'buckler' },
    elite: { weapon: 'bow', head: 'helmet', guard: 'quiver' },
    herald: { weapon: 'bow', head: 'hood', guard: 'quiver' },
  },
  // Büyücüler ve büyüyle güçlendirilmiş askerler.
  dominion: {
    infantry: { weapon: 'staff', head: 'wizard', guard: 'none' },
    fast: { weapon: 'dagger', head: 'hood', guard: 'rune' },
    armored: { weapon: 'sword', head: 'helmet', guard: 'rune' },
    elite: { weapon: 'staff', head: 'wizard', guard: 'rune' },
    herald: { weapon: 'staff', head: 'hood', guard: 'none' },
  },
};

const LOOKS: Record<ThemeId, Record<UnitKind, Look>> = {
  fortress: {
    infantry: { armor: '#b08a60', trim: '#f1e9d6', cloth: '#8a6a48' },
    fast: { armor: '#8fa856', trim: '#e2f0b4', cloth: '#62763c' },
    armored: { armor: '#aeb6bf', trim: '#ffffff', cloth: '#727a84' },
    elite: { armor: '#d0433c', trim: COLORS.goldLight, cloth: COLORS.gold },
    herald: { armor: '#8a3a52', trim: '#ff8a6a', cloth: '#a32038' },
  },
  wilds: {
    infantry: { armor: '#7f9452', trim: '#ffd28a', cloth: '#a8482a' },
    fast: { armor: '#d9822b', trim: '#ffe0a8', cloth: '#6d7c3e' },
    armored: { armor: '#b09070', trim: '#f0dcb8', cloth: '#7c5438' },
    elite: { armor: '#c23a22', trim: '#ffc46b', cloth: '#e08a2a' },
    herald: { armor: '#a83a22', trim: '#ffb05a', cloth: '#b5401f' },
  },
  dominion: {
    infantry: { armor: '#8478e0', trim: '#cfe8ff', cloth: '#5a4ab0' },
    fast: { armor: '#4fa6c4', trim: '#d8f8ff', cloth: '#2f6f94' },
    armored: { armor: '#93a0d8', trim: '#e8ecff', cloth: '#5a63a8' },
    elite: { armor: '#b254d6', trim: '#f4d0ff', cloth: '#7a2fa8' },
    herald: { armor: '#7a52aa', trim: '#c89aff', cloth: '#8a3ac0' },
  },
};

function shape(ctx: CanvasRenderingContext2D, points: readonly [number, number][], fill: string): void {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.stroke();
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** Silah gövdenin arkasında çizilir. */
function drawWeapon(ctx: CanvasRenderingContext2D, weapon: Weapon, look: Look): void {
  ctx.save();
  ctx.strokeStyle = '#8a7150';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (weapon === 'bow') {
    ctx.arc(-3, -2, 16, Math.PI * 0.62, Math.PI * 1.38);
    ctx.stroke();
    ctx.strokeStyle = look.trim;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-9, -17);
    ctx.lineTo(-5, -2);
    ctx.lineTo(-9, 13);
    ctx.moveTo(-5, -2);
    ctx.lineTo(-24, -2);
    ctx.stroke();
    ctx.restore();
    shape(ctx, [[-27, -2], [-21, -5], [-21, 1]], look.trim);
    return;
  }
  if (weapon === 'dagger') {
    ctx.moveTo(-6, 4);
    ctx.lineTo(-12, 0);
  } else if (weapon === 'sword') {
    ctx.moveTo(8, 6);
    ctx.lineTo(10, -2);
    ctx.moveTo(5, -1);
    ctx.lineTo(15, 1);
  } else {
    ctx.moveTo(9, 14);
    ctx.lineTo(7, -24);
  }
  ctx.stroke();
  ctx.restore();
  if (weapon === 'sword') shape(ctx, [[8.5, -3], [12.5, -2], [15, -22], [13, -26]], look.trim);
  else if (weapon === 'dagger') shape(ctx, [[-12, -2], [-22, -7], [-10, 2]], look.trim);
  else if (weapon === 'spear') shape(ctx, [[7, -29], [10, -23], [7, -21], [4, -23]], look.trim);
  else {
    dot(ctx, 7, -27, 6, 'rgba(180, 200, 255, 0.3)');
    dot(ctx, 7, -27, 3, look.trim);
  }
}

/** (x, y) askerin gövde merkezi; `phase` yürüyüş döngüsü (radyan). */
export function drawSoldier(
  ctx: CanvasRenderingContext2D, theme: ThemeId, kind: UnitKind, x: number, y: number, scale: number, phase: number,
): void {
  const look = LOOKS[theme][kind];
  const outfit = OUTFITS[theme][kind];
  const step = Math.sin(phase);
  ctx.save();
  ctx.translate(x, y - Math.abs(step) * 2);
  const size = scale * (kind === 'armored' ? 1.28 : kind === 'elite' ? 1.3 : 1.18);
  ctx.scale(size, size);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#0d0907';
  ctx.lineJoin = 'round';

  // Koyu zeminden ayıran yumuşak hale
  const halo = ctx.createRadialGradient(0, -2, 4, 0, -2, 27);
  halo.addColorStop(0, kind === 'elite' || kind === 'herald' ? 'rgba(224, 87, 62, 0.5)' : 'rgba(241, 233, 214, 0.3)');
  halo.addColorStop(1, 'rgba(241, 233, 214, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, -2, 27, 0, Math.PI * 2);
  ctx.fill();

  // Yer gölgesi
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 21 + Math.abs(step) * 2, 13, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bacaklar
  ctx.strokeStyle = look.cloth;
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-3, 8);
  ctx.lineTo(-3 + step * 6, 20);
  ctx.moveTo(3, 8);
  ctx.lineTo(3 - step * 6, 20);
  ctx.stroke();
  ctx.strokeStyle = '#0d0907';
  ctx.lineWidth = 1.2;

  // Pelerin / silah (gövdenin arkasında)
  if (kind === 'elite' || kind === 'herald') {
    shape(ctx, [[0, -8], [14, -2 - step * 2], [13, 16 + step * 2], [3, 11]], look.cloth);
  }
  if (outfit.guard === 'quiver') {
    shape(ctx, [[5, -8], [12, -12], [16, 6], [9, 9]], look.cloth);
    shape(ctx, [[11, -12], [14, -20], [16, -11]], look.trim);
  }
  drawWeapon(ctx, outfit.weapon, look);

  // Gövde
  shape(ctx, [[-8, -6], [8, -6], [6, 10], [-6, 10]], look.armor);
  ctx.fillStyle = look.trim;
  ctx.fillRect(-6, 5, 12, 2.5);

  // Baş ve miğfer
  dot(ctx, 0, -12, 6.5, '#d9b48a');
  if (outfit.head === 'hood') {
    shape(ctx, [[-8, -8], [-6, -19], [0, -23], [8, -17], [8, -8], [3, -13], [-4, -13]], look.cloth);
  } else if (outfit.head === 'wizard') {
    shape(ctx, [[-11, -15], [11, -15], [6, -19], [5, -31], [-5, -19]], look.cloth);
    dot(ctx, 5, -31, 2, look.trim);
  } else {
    shape(ctx, [[-7.5, -11], [-6, -18], [0, -21], [6, -18], [7.5, -11], [0, -14]], look.armor);
    if (kind === 'elite') {
      shape(ctx, [[-6, -18], [-10, -27], [-2, -21]], look.trim);
      shape(ctx, [[6, -18], [10, -27], [2, -21]], look.trim);
    }
    if (kind === 'armored') shape(ctx, [[-2, -21], [0, -27], [2, -21]], look.trim);
  }
  dot(ctx, -3.2, -11.5, 1.3, kind === 'herald' || kind === 'elite' ? '#ffd9a0' : '#1c1612');

  // Kalkan / omuzluk
  if (outfit.guard === 'tower') {
    shape(ctx, [[-13, -5], [-3, -7], [-3, 7], [-8, 13], [-13, 7]], look.armor);
    dot(ctx, -8, 2, 2.4, look.trim);
  } else if (outfit.guard === 'buckler') {
    dot(ctx, -7, 3, 6, look.armor);
    ctx.stroke();
    dot(ctx, -7, 3, 2, look.trim);
  } else if (outfit.guard === 'rune') {
    ctx.strokeStyle = look.trim;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-8, 2, 7, 0, Math.PI * 2);
    ctx.moveTo(-8, -3);
    ctx.lineTo(-8, 7);
    ctx.moveTo(-12, 2);
    ctx.lineTo(-4, 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** Yenilen asker: geriye devrilip parçalarına ayrılır. `t` 0..1. */
export function drawFallen(
  ctx: CanvasRenderingContext2D, theme: ThemeId, kind: UnitKind, x: number, y: number, scale: number, t: number,
): void {
  ctx.save();
  ctx.globalAlpha = 1 - t * t;
  ctx.translate(x + t * 22, y + t * t * 14);
  ctx.rotate(t * 1.5);
  drawSoldier(ctx, theme, kind, 0, 0, scale * (1 - t * 0.25), 0);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 1 - t;
  ctx.fillStyle = LOOKS[theme][kind].trim;
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const distance = 8 + t * 30;
    ctx.fillRect(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance + t * t * 18, 3.5, 3.5);
  }
  ctx.restore();
}
