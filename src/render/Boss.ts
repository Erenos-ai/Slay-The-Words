// Boss çizimleri: sağ bölgede duran dev. Yalnızca okur; boyutu BOSS_ZONE içinde kalır.
import { BOSS_ZONE, type BossId } from '../core/bosses';
import { WORLD, type Boss } from '../core/Types';
import { COLORS, MONO } from './theme';

export const bossAnchor = (worldWidth: number): { x: number; y: number } =>
  ({ x: worldWidth - BOSS_ZONE / 2, y: 420 });

/** Renderer'ın tuttuğu geçici görsel durum; hepsi saniye cinsinden geri sayar. */
export interface BossFx {
  hit: number;
  cast: number;
  /** Koruma kırıntısı. */
  guard: number;
}

interface Pose {
  time: number;
  hit: number;
  /** 0..1 saldırı hareketi. */
  cast: number;
  /** 0..1 ok salvosu hazırlığı. */
  windup: number;
  rage: number;
  calm: boolean;
}

type Points = readonly (readonly [number, number])[];

function shape(ctx: CanvasRenderingContext2D, points: Points, fill: string): void {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.stroke();
}

function aura(ctx: CanvasRenderingContext2D, y: number, radius: number, rgb: string, alpha: number): void {
  const glow = ctx.createRadialGradient(0, y, 30, 0, y, radius);
  glow.addColorStop(0, `rgba(${rgb}, ${Math.min(1, alpha)})`);
  glow.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function eyes(ctx: CanvasRenderingContext2D, y: number, color: string, blur: number): void {
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  for (const x of [-12, 12]) {
    ctx.beginPath();
    ctx.ellipse(x, y, 6, 3, x < 0 ? 0.3 : -0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
}

/** Zırhlı komutan: dev kılıç, kule kalkan, boynuzlu miğfer. */
function commander(ctx: CanvasRenderingContext2D, pose: Pose): void {
  aura(ctx, -50, 180, '176, 60, 40', 0.28 + pose.rage * 0.12 + pose.hit);
  // Pelerin
  shape(ctx, [[-56, -82], [56, -82], [92, 150], [30, 128], [-6, 156], [-84, 140]], '#4a0f18');
  // Kılıç: saldırırken aşağı savrulur.
  ctx.save();
  ctx.translate(60, -30);
  ctx.rotate(0.28 - pose.cast * 1.1);
  shape(ctx, [[-9, -30], [-11, -190], [0, -214], [11, -190], [9, -30]], '#c9ced6');
  shape(ctx, [[-30, -30], [30, -30], [26, -18], [-26, -18]], COLORS.gold);
  shape(ctx, [[-6, -18], [6, -18], [6, 16], [-6, 16]], '#3b2a1c');
  ctx.restore();
  // Bacaklar ve gövde
  shape(ctx, [[-40, 50], [-8, 50], [-12, 150], [-48, 150]], '#4c525b');
  shape(ctx, [[8, 50], [40, 50], [48, 150], [12, 150]], '#4c525b');
  shape(ctx, [[-60, -78], [60, -78], [42, 56], [-42, 56]], '#767e89');
  shape(ctx, [[-30, -66], [30, -66], [20, 40], [-20, 40]], '#8a1d28');
  shape(ctx, [[0, -48], [16, -18], [0, 20], [-16, -18]], COLORS.gold);
  for (const side of [-1, 1]) {
    shape(ctx, [[48 * side, -86], [102 * side, -72], [96 * side, -34], [54 * side, -42]], '#8b939e');
    shape(ctx, [[72 * side, -80], [96 * side, -112], [92 * side, -74]], COLORS.gold);
  }
  // Miğfer
  shape(ctx, [[-32, -78], [-34, -130], [0, -152], [34, -130], [32, -78]], '#9aa2ad');
  shape(ctx, [[-32, -128], [-66, -150], [-74, -188], [-44, -158], [-20, -144]], COLORS.gold);
  shape(ctx, [[32, -128], [66, -150], [74, -188], [44, -158], [20, -144]], COLORS.gold);
  shape(ctx, [[-24, -114], [24, -114], [20, -98], [-20, -98]], '#120a0a');
  shape(ctx, [[-5, -98], [5, -98], [4, -80], [-4, -80]], '#120a0a');
  eyes(ctx, -106, pose.rage >= 2 ? '#ffd0a0' : '#ff7a4d', 12 + pose.rage * 8 + pose.hit * 80);
  // Kule kalkan
  shape(ctx, [[-108, -48], [-44, -56], [-40, 56], [-74, 100], [-108, 62]], '#5a626d');
  shape(ctx, [[-98, -38], [-54, -44], [-52, 50], [-74, 78], [-98, 54]], '#7a1420');
  shape(ctx, [[-76, -26], [-62, 6], [-76, 46], [-90, 6]], COLORS.gold);
}

/** Avcı lideri: ince uzun silüet, boynuzlu başlık, dev yay. */
function huntsman(ctx: CanvasRenderingContext2D, pose: Pose): void {
  const draw = Math.max(pose.windup, pose.cast);
  aura(ctx, -40, 170, '214, 100, 30', 0.24 + pose.rage * 0.1 + pose.windup * 0.35 + pose.hit);
  // Yırtık pelerin
  const flap = pose.calm ? 0 : Math.sin(pose.time * 3) * 8;
  shape(ctx, [[-18, -88], [34, -88], [96 + flap, 20], [68, 26], [100 + flap, 100], [52, 82], [58 + flap, 140], [8, 90]], '#7a2412');
  // Sadak
  shape(ctx, [[18, -92], [46, -106], [66, -30], [38, -18]], '#4a2c18');
  for (const x of [26, 38, 48]) shape(ctx, [[x, -102], [x + 8, -134], [x + 14, -104]], '#d9822b');
  // Bacaklar: geniş duruş
  shape(ctx, [[-22, 34], [2, 38], [-34, 100], [-30, 152], [-52, 152], [-54, 96]], '#2f2416');
  shape(ctx, [[4, 36], [28, 32], [52, 98], [60, 152], [38, 152], [26, 100]], '#2f2416');
  // Gövde
  shape(ctx, [[-30, -80], [34, -80], [26, 40], [-22, 40]], '#4d5a2c');
  shape(ctx, [[-30, -80], [-18, -80], [26, 24], [26, 40]], '#8a5a2a');
  // Kukuleta ve geyik boynuzları
  ctx.save();
  ctx.strokeStyle = '#d8c8a2';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(14 * side, -134);
    ctx.lineTo(38 * side, -166);
    ctx.lineTo(34 * side, -196);
    ctx.moveTo(38 * side, -166);
    ctx.lineTo(62 * side, -180);
    ctx.moveTo(28 * side, -154);
    ctx.lineTo(52 * side, -150);
    ctx.stroke();
  }
  ctx.restore();
  shape(ctx, [[-32, -78], [-30, -126], [0, -148], [30, -126], [32, -78], [0, -96]], '#8a2f1c');
  shape(ctx, [[-18, -96], [-18, -120], [18, -120], [18, -96], [0, -86]], '#140c08');
  eyes(ctx, -108, '#ffb03a', 10 + pose.rage * 8 + pose.windup * 24 + pose.hit * 80);

  // Dev yay (sola nişan) ve gerilen kiriş
  const pull = -56 + draw * 70;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#8a5a2a';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-60, -146);
  ctx.quadraticCurveTo(-132, -30, -60, 90);
  ctx.stroke();
  ctx.strokeStyle = COLORS.parchment;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-60, -146);
  ctx.lineTo(pull, -28);
  ctx.lineTo(-60, 90);
  ctx.stroke();
  ctx.restore();
  // Yay kolu ve çeken kol
  shape(ctx, [[-26, -66], [-96, -38], [-92, -22], [-22, -42]], '#4d5a2c');
  shape(ctx, [[30, -66], [pull + 6, -34], [pull, -22], [26, -42]], '#8a5a2a');
  // Ok
  ctx.save();
  ctx.strokeStyle = '#d8c8a2';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pull, -28);
  ctx.lineTo(pull - 40, -28);
  ctx.stroke();
  ctx.restore();
  shape(ctx, [[pull - 56, -28], [pull - 38, -37], [pull - 38, -19]], pose.windup > 0 ? '#ff6a3a' : '#c9ced6');
}

/** Büyü ustası: havada süzülen cübbe, asa, dönen rünler. */
function overlord(ctx: CanvasRenderingContext2D, pose: Pose): void {
  const spin = pose.calm ? 0 : pose.time * (0.5 + pose.rage * 0.3);
  const float = pose.calm ? 0 : Math.sin(pose.time * 1.3) * 10;
  aura(ctx, -50, 195, '120, 100, 240', 0.34 + pose.rage * 0.12 + pose.hit + pose.cast * 0.3);
  ctx.translate(0, float - 12);
  // Arkadaki rün çemberi
  ctx.save();
  ctx.translate(0, -70);
  ctx.rotate(spin * 0.4);
  ctx.strokeStyle = pose.rage ? 'rgba(214, 140, 255, 0.7)' : 'rgba(150, 190, 255, 0.55)';
  for (const radius of [92, 106]) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 10; i++) {
    ctx.rotate(Math.PI / 5);
    ctx.strokeRect(95, -4, 8, 8);
  }
  ctx.restore();
  // Cübbe: alt kenarı dumana dönüşür.
  shape(ctx, [[-40, -80], [40, -80], [84, 120], [50, 100], [44, 158], [18, 112], [0, 170], [-20, 112], [-46, 156], [-52, 98], [-86, 122]], '#2a1d5e');
  shape(ctx, [[-18, -74], [18, -74], [30, 106], [0, 130], [-30, 106]], '#4a2f96');
  for (let y = -52; y < 80; y += 34) shape(ctx, [[0, y - 10], [9, y], [0, y + 10], [-9, y]], '#bfe4ff');
  // Yüksek yaka ve baş
  shape(ctx, [[-20, -78], [-64, -132], [-44, -62]], '#5a2f8a');
  shape(ctx, [[20, -78], [64, -132], [44, -62]], '#5a2f8a');
  shape(ctx, [[-26, -76], [-24, -122], [0, -134], [24, -122], [26, -76], [0, -66]], '#0d0a1e');
  eyes(ctx, -102, pose.rage >= 2 ? '#ffd8ff' : '#9fe0ff', 18 + pose.cast * 30 + pose.hit * 80);
  shape(ctx, [[-28, -124], [-36, -176], [-14, -146], [0, -196], [14, -146], [36, -176], [28, -124], [0, -136]], '#8f8cf0');
  // Asa ve küre
  ctx.save();
  ctx.translate(-78, -10);
  ctx.rotate(-0.12 - pose.cast * 0.5);
  shape(ctx, [[-5, -120], [5, -120], [5, 130], [-5, 130]], '#3a2a50');
  const orb = ctx.createRadialGradient(0, -140, 2, 0, -140, 36 + pose.cast * 20);
  orb.addColorStop(0, '#ffffff');
  orb.addColorStop(0.35, '#a98cff');
  orb.addColorStop(1, 'rgba(120, 100, 240, 0)');
  ctx.fillStyle = orb;
  ctx.beginPath();
  ctx.arc(0, -140, 36 + pose.cast * 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Süzülen kristaller
  for (let i = 0; i < 4; i++) {
    const angle = spin + (i * Math.PI) / 2;
    const x = Math.cos(angle) * 94;
    const y = -20 + Math.sin(angle) * 34;
    shape(ctx, [[x, y - 14], [x + 7, y], [x, y + 14], [x - 7, y]], '#bfe4ff');
  }
}

interface Style {
  paint: (ctx: CanvasRenderingContext2D, pose: Pose) => void;
  /** Kelime bağı ve parçalanma renkleri. */
  tether: string;
  shards: readonly [string, string, string];
}

const STYLES: Record<BossId, Style> = {
  commander: { paint: commander, tether: 'rgba(224, 87, 62, 0.28)', shards: ['#c9ced6', COLORS.gold, '#7a1420'] },
  huntsman: { paint: huntsman, tether: 'rgba(255, 150, 60, 0.3)', shards: ['#d9822b', '#4d5a2c', '#8a2f1c'] },
  overlord: { paint: overlord, tether: 'rgba(160, 150, 255, 0.34)', shards: ['#bfe4ff', '#a98cff', '#4a2f96'] },
};

const styleOf = (id: string): Style => STYLES[id as BossId] ?? STYLES.commander;

/** Boss'tan kelime habercisine uzanan soluk bağ. */
export function drawTether(
  ctx: CanvasRenderingContext2D, id: string, worldWidth: number, x: number, y: number, time: number,
): void {
  const from = bossAnchor(worldWidth);
  ctx.save();
  ctx.strokeStyle = styleOf(id).tether;
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 9]);
  ctx.lineDashOffset = time * 30;
  ctx.beginPath();
  ctx.moveTo(from.x - 40, from.y - 30);
  ctx.quadraticCurveTo((from.x + x) / 2, Math.min(from.y, y) - 40, x, y);
  ctx.stroke();
  ctx.restore();
}

/** Her boss kendi yolundan sahneye girer. */
function entry(id: string, enter: number): { x: number; y: number; scale: number } {
  const left = 1 - enter;
  // Avcı yukarıdan atlar, büyücü belirir, komutan yürüyerek gelir.
  if (id === 'huntsman') return { x: left * 140, y: -left * 480, scale: 1 };
  if (id === 'overlord') return { x: 0, y: 0, scale: 0.2 + enter * 0.8 };
  return { x: left * 320, y: -Math.abs(Math.sin(left * Math.PI * 4)) * 16 * left, scale: 1 };
}

export function drawBoss(
  ctx: CanvasRenderingContext2D, boss: Readonly<Boss>, worldWidth: number, time: number, fx: BossFx, calm: boolean,
): void {
  const anchor = bossAnchor(worldWidth);
  const enter = 1 - (1 - boss.entrance) ** 3;
  const move = calm ? { x: 0, y: 0, scale: 1 } : entry(boss.id, enter);
  const death = boss.death;
  const rage = boss.phase - 1;
  const breathe = calm ? 0 : Math.sin(time * (1.6 + rage * 0.8)) * 4;
  const shake = !calm && death > 0 ? Math.sin(time * 60) * 7 * (1 - death) : 0;
  const style = styleOf(boss.id);

  ctx.save();
  ctx.translate(anchor.x + move.x + shake + fx.hit * 40, anchor.y + move.y + breathe + death * death * 140);
  ctx.scale(move.scale, move.scale);
  ctx.globalAlpha = Math.max(0, (1 - death ** 2) * (calm || boss.id === 'overlord' ? enter : 1));
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#0b0605';
  ctx.save();
  style.paint(ctx, {
    time, hit: fx.hit, cast: Math.min(1, fx.cast / 0.45), windup: boss.windup, rage, calm,
  });
  ctx.restore();
  if (boss.guard > 0) drawGuard(ctx, boss, time, fx.guard, calm);
  ctx.restore();

  if (death > 0) drawCollapse(ctx, style, anchor.x, Math.min(anchor.y - 40, WORLD.height - 120), death);
}

/** Zırh plakaları ya da büyü kalkanı; kalan yük kadar parça. */
function drawGuard(
  ctx: CanvasRenderingContext2D, boss: Readonly<Boss>, time: number, spark: number, calm: boolean,
): void {
  const ward = boss.guardKind === 'ward';
  ctx.save();
  ctx.translate(0, -34);
  const radius = (ward ? 108 : 104) + spark * 20;
  if (ward) {
    const fill = ctx.createRadialGradient(0, 0, radius * 0.6, 0, 0, radius);
    fill.addColorStop(0, 'rgba(130, 170, 255, 0)');
    fill.addColorStop(1, 'rgba(150, 190, 255, 0.28)');
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = ward ? '#bfe4ff' : COLORS.goldLight;
  ctx.lineWidth = 6;
  ctx.globalAlpha *= Math.min(1, 0.6 + spark);
  const turn = ward ? (calm ? 0 : time * 0.8) : Math.PI * 0.6;
  const step = (Math.PI * (ward ? 2 : 0.8)) / Math.max(1, boss.maxGuard);
  for (let i = 0; i < boss.guard; i++) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, turn + i * step + 0.06, turn + (i + 1) * step - 0.06);
    ctx.stroke();
  }
  ctx.restore();
}

/** Ok salvosu uyarısı: hedef şeritler dolan kızıl izlerle gösterilir. */
export function drawBarrage(
  ctx: CanvasRenderingContext2D, boss: Readonly<Boss>, worldWidth: number, time: number, calm: boolean,
): void {
  if (!boss.targetLanes.length) return;
  const right = worldWidth - BOSS_ZONE;
  const pulse = calm ? 0.7 : 0.55 + 0.35 * Math.sin(time * 12);
  ctx.save();
  for (const lane of boss.targetLanes) {
    const y = WORLD.laneTop + lane * WORLD.laneGap;
    const reach = (right - WORLD.defenseX) * boss.windup;
    const trail = ctx.createLinearGradient(right - reach, 0, right, 0);
    trail.addColorStop(0, 'rgba(255, 96, 48, 0)');
    trail.addColorStop(1, `rgba(255, 96, 48, ${0.28 * pulse})`);
    ctx.fillStyle = trail;
    ctx.fillRect(right - reach, y - 22, reach, 44);
    ctx.strokeStyle = `rgba(255, 150, 90, ${pulse})`;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(WORLD.defenseX, y);
    ctx.lineTo(right, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = `rgba(255, 196, 107, ${pulse})`;
    ctx.font = `800 20px ${MONO}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('◄◄ !', right - 6, y);
  }
  ctx.restore();
}

/** Ölüm: yayılan halkalar ve saçılan parçalar. */
function drawCollapse(ctx: CanvasRenderingContext2D, style: Style, x: number, y: number, t: number): void {
  ctx.save();
  ctx.globalAlpha = 1 - t;
  ctx.lineWidth = 5;
  ctx.strokeStyle = style.shards[0];
  for (const delay of [0, 0.25, 0.5]) {
    if (t <= delay) continue;
    ctx.beginPath();
    ctx.arc(x, y, (t - delay) * 260, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 36; i++) {
    const angle = i * 2.4;
    const distance = t * (90 + (i % 7) * 30);
    ctx.fillStyle = style.shards[i % 3] ?? style.shards[0];
    ctx.fillRect(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance + t * t * 120, 7, 7);
  }
  ctx.restore();
}
