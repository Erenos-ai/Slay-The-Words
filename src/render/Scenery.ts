// Act'e göre gök, silüetler ve parçacıklar. Silüetler bir kez çizilip önbelleğe alınır. Yalnızca görsel.
import { createRng, type Rng } from '../core/map/rng';
import { WORLD, type ActTheme } from '../core/Types';

export interface Area { left: number; top: number; width: number; height: number }

interface Mote { x: number; y: number; depth: number; phase: number }

const SPAN = 1800;
const MOTES = 70;
const CACHE_LIMIT = 4;

const between = (rng: Rng, min: number, max: number): number => min + rng() * (max - min);

function polygon(ctx: CanvasRenderingContext2D, points: readonly (readonly [number, number])[]): void {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}

/** Surlar, kuleler ve mazgallar. */
function fortress(ctx: CanvasRenderingContext2D, w: number, h: number, theme: ActTheme, boss: boolean, rng: Rng): void {
  const wall = (base: number, color: string, scale: number): void => {
    ctx.fillStyle = color;
    for (let x = -20; x < w;) {
      const width = between(rng, 90, 190) * scale;
      const height = between(rng, 60, 150) * scale;
      const tower = rng() < 0.28;
      const top = base - height - (tower ? 90 * scale : 0);
      ctx.fillRect(x, top, width, h - top);
      for (let m = x; m < x + width - 8; m += 22 * scale) ctx.fillRect(m, top - 11 * scale, 12 * scale, 12 * scale);
      if (tower) polygon(ctx, [[x - 6, top - 10], [x + width / 2, top - 70 * scale], [x + width + 6, top - 10]]);
      // Pencerelerde sönük mum ışığı.
      ctx.fillStyle = `rgba(${theme.glow}, 0.35)`;
      for (let i = 0; i < 3; i++) {
        if (rng() < 0.55) ctx.fillRect(x + between(rng, 12, width - 18), top + between(rng, 18, height), 6, 13);
      }
      ctx.fillStyle = color;
      x += width + between(rng, -4, 26);
    }
  };
  wall(h - 60, theme.far, 1.1);
  wall(h + 6, theme.near, 0.75);
  // Taş örgü
  ctx.strokeStyle = 'rgba(200, 170, 130, 0.045)';
  ctx.lineWidth = 1.5;
  for (let y = 90, row = 0; y < h; y += 46, row++) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    for (let x = (row % 2) * 48; x < w; x += 96) {
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 46);
    }
    ctx.stroke();
  }
  if (!boss) return;
  // Boss arenası: savaş sancakları.
  for (let i = 0; i < 5; i++) {
    const x = w * (0.14 + i * 0.18);
    ctx.fillStyle = 'rgba(122, 20, 32, 0.55)';
    polygon(ctx, [[x - 26, 0], [x + 26, 0], [x + 26, 190], [x, 164], [x - 26, 190]]);
    ctx.fillStyle = 'rgba(194, 154, 69, 0.35)';
    polygon(ctx, [[x, 56], [x + 13, 82], [x, 108], [x - 13, 82]]);
  }
}

/** Uzak tepeler, sonbahar ormanı, kayalar ve avcı çadırları. */
function wilds(ctx: CanvasRenderingContext2D, w: number, h: number, theme: ActTheme, boss: boolean, rng: Rng): void {
  // Alçak güneş; boss savaşında kızıl ay.
  const sun = ctx.createRadialGradient(w * 0.72, h * 0.3, 0, w * 0.72, h * 0.3, 190);
  sun.addColorStop(0, boss ? 'rgba(230, 64, 36, 0.75)' : 'rgba(255, 176, 80, 0.5)');
  sun.addColorStop(0.34, boss ? 'rgba(200, 40, 28, 0.55)' : 'rgba(240, 130, 48, 0.3)');
  sun.addColorStop(0.36, `rgba(${theme.glow}, 0.12)`);
  sun.addColorStop(1, `rgba(${theme.glow}, 0)`);
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = theme.far;
  const ridge: [number, number][] = [[0, h]];
  for (let x = 0; x <= w + 80; x += 80) ridge.push([x, h - between(rng, 150, 270)]);
  ridge.push([w + 80, h]);
  polygon(ctx, ridge);

  const pine = (x: number, base: number, height: number, color: string): void => {
    ctx.fillStyle = color;
    ctx.fillRect(x - height * 0.03, base - height * 0.2, height * 0.06, height * 0.2);
    for (let i = 0; i < 3; i++) {
      const top = base - height + i * height * 0.22;
      const half = height * (0.14 + i * 0.07);
      polygon(ctx, [[x, top], [x + half, top + height * 0.36], [x - half, top + height * 0.36]]);
    }
  };
  for (let x = 0; x < w; x += between(rng, 30, 62)) {
    pine(x, h - between(rng, 40, 90), between(rng, 70, 150), rng() < 0.5 ? '#42170e' : '#262012');
  }
  // Ön plan: yalnızca alt kenar ve kenarlar, kelimelerin yolu açık kalır.
  for (let x = 0; x < w; x += between(rng, 70, 150)) pine(x, h + 20, between(rng, 80, 140), theme.near);
  pine(w - 40, h + 10, 330, theme.near);
  pine(30, h + 10, 290, theme.near);
  ctx.fillStyle = theme.near;
  for (let i = 0; i < 6; i++) {
    const x = rng() * w;
    const size = between(rng, 24, 58);
    polygon(ctx, [[x - size, h], [x - size * 0.5, h - size * 0.7], [x + size * 0.2, h - size], [x + size, h]]);
  }
  for (const at of [0.3, 0.64]) {
    const x = w * at;
    ctx.fillStyle = '#2b1a10';
    polygon(ctx, [[x - 62, h - 8], [x, h - 92], [x + 62, h - 8]]);
    ctx.fillStyle = `rgba(${theme.glow}, 0.5)`;
    polygon(ctx, [[x - 14, h - 8], [x, h - 52], [x + 14, h - 8]]);
  }
}

function glyph(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, rng: Rng): void {
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.lineTo(x, y + size);
  for (let i = 0; i < 3; i++) {
    ctx.moveTo(x, y + between(rng, -size, size));
    ctx.lineTo(x + between(rng, -size, size) * 0.8, y + between(rng, -size, size));
  }
  ctx.stroke();
}

/** Büyücü kuleleri, süzülen kalıntılar ve rün çemberleri. */
function dominion(ctx: CanvasRenderingContext2D, w: number, h: number, theme: ActTheme, boss: boolean, rng: Rng): void {
  for (let i = 0; i < 140; i++) {
    ctx.fillStyle = `rgba(200, 220, 255, ${between(rng, 0.08, 0.5)})`;
    ctx.fillRect(rng() * w, rng() * h * 0.75, 1.8, 1.8);
  }
  const spire = (x: number, width: number, height: number, color: string): void => {
    ctx.fillStyle = color;
    polygon(ctx, [[x - width / 2, h], [x - width * 0.3, h - height], [x + width * 0.3, h - height], [x + width / 2, h]]);
    polygon(ctx, [[x - width * 0.46, h - height], [x, h - height - width * 1.5], [x + width * 0.46, h - height]]);
    ctx.fillStyle = `rgba(${theme.glow}, 0.7)`;
    for (let y = h - height + 20; y < h - 30; y += between(rng, 40, 80)) ctx.fillRect(x - 3, y, 6, 12);
  };
  for (let x = 60; x < w; x += between(rng, 170, 280)) spire(x, between(rng, 40, 70), between(rng, 150, 290), theme.far);
  for (let x = 0; x < w; x += between(rng, 210, 330)) spire(x, between(rng, 50, 90), between(rng, 50, 120), theme.near);

  // Süzülen kaya parçaları
  for (let i = 0; i < 7; i++) {
    const x = rng() * w;
    const y = between(rng, 90, h * 0.62);
    const size = between(rng, 18, 46);
    ctx.fillStyle = theme.far;
    polygon(ctx, [[x - size, y], [x - size * 0.3, y - size * 0.3], [x + size, y - size * 0.1], [x + size * 0.2, y + size * 0.9]]);
    ctx.fillStyle = `rgba(${theme.glow}, 0.55)`;
    ctx.fillRect(x - size * 0.8, y - 1, size * 1.5, 1.5);
  }
  ctx.strokeStyle = `rgba(${theme.glow}, 0.16)`;
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) glyph(ctx, rng() * w, between(rng, 60, h - 60), between(rng, 8, 18), rng);

  if (!boss) return;
  // Boss arenası: dev rün çemberi.
  ctx.strokeStyle = 'rgba(190, 120, 255, 0.28)';
  for (const radius of [150, 232, 252]) {
    ctx.beginPath();
    ctx.arc(w * 0.55, h * 0.48, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    glyph(ctx, w * 0.55 + Math.cos(angle) * 242, h * 0.48 + Math.sin(angle) * 242, 7, rng);
  }
}

const PAINTERS = { fortress, wilds, dominion } as const;
const LEAF_COLORS = ['#d9822b', '#b5401f', '#e0a63c', '#8a2a1a'] as const;

export class Scenery {
  private readonly cache = new Map<string, HTMLCanvasElement>();
  private readonly motes: Mote[] = Array.from({ length: MOTES }, () => ({
    x: Math.random() * SPAN, y: Math.random() * WORLD.height,
    depth: 0.3 + Math.random() * 0.7, phase: Math.random() * Math.PI * 2,
  }));
  private time = 0;

  update(dt: number, theme: ActTheme): void {
    this.time += dt;
    for (const mote of this.motes) {
      if (theme.id === 'wilds') {
        // Rüzgâr: sağdan sola ve aşağı savrulur.
        mote.x -= mote.depth * (70 + Math.sin(this.time * 0.6) * 40) * dt;
        mote.y += mote.depth * 34 * dt;
      } else if (theme.id === 'dominion') {
        mote.x -= mote.depth * 8 * dt;
        mote.y -= mote.depth * 20 * dt;
      } else mote.x -= mote.depth * 22 * dt;
      if (mote.x < -60) mote.x += SPAN;
      if (mote.y > WORLD.height + 10) mote.y -= WORLD.height + 20;
      if (mote.y < -10) mote.y += WORLD.height + 20;
    }
  }

  draw(ctx: CanvasRenderingContext2D, area: Area, theme: ActTheme, boss: boolean): void {
    const [top, bottom] = boss ? theme.threatSky : theme.sky;
    const sky = ctx.createLinearGradient(0, area.top, 0, area.top + area.height);
    sky.addColorStop(0, top);
    sky.addColorStop(1, bottom);
    ctx.fillStyle = sky;
    ctx.fillRect(area.left, area.top, area.width, area.height);
    ctx.drawImage(this.layer(area, theme, boss), area.left, area.top, area.width, area.height);

    const glowX = area.left + area.width * 0.55;
    const glowY = area.top + area.height * 0.5;
    const pulse = 1 + Math.sin(this.time * 0.9) * 0.08;
    const glow = ctx.createRadialGradient(glowX, glowY, 0, glowX, glowY, area.width * 0.6);
    glow.addColorStop(0, `rgba(${boss ? theme.threatGlow : theme.glow}, ${0.18 * pulse})`);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(area.left, area.top, area.width, area.height);
  }

  drawParticles(ctx: CanvasRenderingContext2D, theme: ActTheme): void {
    ctx.save();
    const base = ctx.globalAlpha;
    this.motes.forEach((mote, i) => {
      const y = mote.y + Math.sin(this.time * 0.7 + mote.phase) * 8;
      if (theme.id === 'wilds') {
        if (i % 2) return;
        ctx.save();
        ctx.translate(mote.x, y);
        ctx.rotate(this.time * mote.depth * 1.6 + mote.phase);
        ctx.globalAlpha = base * (0.2 + mote.depth * 0.45);
        ctx.fillStyle = LEAF_COLORS[(i / 2) % LEAF_COLORS.length] ?? LEAF_COLORS[0];
        ctx.beginPath();
        ctx.ellipse(0, 0, 3 + mote.depth * 4, 1.4 + mote.depth * 1.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (theme.id === 'dominion') {
        const twinkle = 0.5 + 0.5 * Math.sin(this.time * 2 + mote.phase);
        ctx.fillStyle = i % 3 ? '#a9b6ff' : '#d59cff';
        ctx.globalAlpha = base * (0.08 + mote.depth * 0.35) * twinkle;
        ctx.beginPath();
        ctx.arc(mote.x, y, mote.depth * 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = base * (0.3 + 0.5 * twinkle);
        ctx.fillRect(mote.x - 1, y - 1, 2, 2);
      } else {
        ctx.globalAlpha = base * (0.08 + mote.depth * 0.25);
        ctx.fillStyle = theme.accentLight;
        ctx.beginPath();
        ctx.arc(mote.x, y, mote.depth * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.restore();
  }

  private layer(area: Area, theme: ActTheme, boss: boolean): HTMLCanvasElement {
    const width = Math.ceil(area.width);
    const height = Math.ceil(area.height);
    const key = `${theme.id}|${boss}|${width}x${height}`;
    let canvas = this.cache.get(key);
    if (canvas) return canvas;
    canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    // Sabit tohum: yeniden boyutlandırmada manzara değişmez.
    if (ctx) PAINTERS[theme.id](ctx, width, height, theme, boss, createRng('scenery', theme.id));
    const oldest = this.cache.keys().next().value;
    if (this.cache.size >= CACHE_LIMIT && oldest !== undefined) this.cache.delete(oldest);
    this.cache.set(key, canvas);
    return canvas;
  }
}
