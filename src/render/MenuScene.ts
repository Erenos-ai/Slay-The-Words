// Ana menü sahnesi: farklı derinliklerde süzülen kelimeler, parlayan harfler, sis ve toz. Yalnızca görsel.
import { upper } from '../core/turkish';
import { WORLD, type Lang } from '../core/Types';
import { WORDS } from '../core/WordBank';
import type { Area } from './Scenery';
import { COLORS, MONO } from './theme';

interface Drifter {
  text: string;
  /** Alan içinde 0..1 konum. */
  x: number;
  y: number;
  /** 0 uzak .. 1 yakın. */
  depth: number;
  age: number;
  life: number;
  glow: boolean;
}

const WORD_COUNT = 30;
const LETTER_COUNT = 8;
const DUST_COUNT = 40;

export class MenuScene {
  private words: Drifter[] = [];
  private letters: Drifter[] = [];
  private pool: readonly string[] = [];
  private lang: Lang = 'en';
  private time = 0;
  /** Fare konumu -1..1; `ease` yumuşatılmış hâli. */
  private pointer = { x: 0, y: 0 };
  private ease = { x: 0, y: 0 };
  private readonly dust = Array.from({ length: DUST_COUNT }, () => ({
    x: Math.random(), y: Math.random(), depth: Math.random(),
  }));

  setPointer(x: number, y: number): void {
    this.pointer = { x, y };
  }

  draw(ctx: CanvasRenderingContext2D, area: Area, lang: Lang, dt: number, calm: boolean): void {
    if (lang !== this.lang || !this.words.length) this.fill(lang);
    const step = calm ? 0 : dt;
    this.time += step;
    const follow = Math.min(1, step * 3);
    if (calm) this.ease = { x: 0, y: 0 };
    else {
      this.ease.x += (this.pointer.x - this.ease.x) * follow;
      this.ease.y += (this.pointer.y - this.ease.y) * follow;
    }

    const sky = ctx.createLinearGradient(0, area.top, 0, area.top + area.height);
    sky.addColorStop(0, '#1d1210');
    sky.addColorStop(1, '#0b0807');
    ctx.fillStyle = sky;
    ctx.fillRect(area.left, area.top, area.width, area.height);
    this.light(ctx, area, 0.5, 0.3, '170, 100, 44', 0.2 + Math.sin(this.time * 0.5) * 0.035);
    this.light(ctx, area, 0.14, 0.9, '140, 28, 40', 0.24 + Math.sin(this.time * 0.37 + 2) * 0.05);
    this.light(ctx, area, 0.88, 0.8, '194, 154, 69', 0.1 + Math.sin(this.time * 0.43 + 4) * 0.03);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const word of this.words) this.drift(ctx, area, word, step);
    for (const letter of this.letters) this.drift(ctx, area, letter, step);
    this.mist(ctx, area);
    for (const mote of this.dust) {
      mote.y -= step * (0.008 + mote.depth * 0.014);
      if (mote.y < 0) mote.y += 1;
      ctx.fillStyle = `rgba(240, 213, 138, ${0.06 + mote.depth * 0.25})`;
      ctx.fillRect(
        area.left + mote.x * area.width + this.ease.x * mote.depth * 22,
        area.top + mote.y * area.height + this.ease.y * mote.depth * 14,
        1 + mote.depth * 2, 1 + mote.depth * 2,
      );
    }
    ctx.restore();

    const cx = area.left + area.width / 2;
    const cy = area.top + area.height / 2;
    const radius = Math.hypot(area.width, area.height) / 2;
    const vignette = ctx.createRadialGradient(cx, cy, radius * 0.4, cx, cy, radius);
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(0, 0, 0, 0.7)');
    ctx.fillStyle = vignette;
    ctx.fillRect(area.left, area.top, area.width, area.height);
  }

  private randomWord(): string {
    return upper(this.pool[Math.floor(Math.random() * this.pool.length)] ?? '', this.lang);
  }

  private fill(lang: Lang): void {
    this.lang = lang;
    this.pool = WORDS[lang].filter((w) => w.length >= 4);
    const make = (text: string, i: number, count: number, glow: boolean): Drifter => ({
      text,
      glow,
      // Eşit aralıklı sütunlar: kelimeler yığılmaz.
      x: (i + Math.random()) / count,
      y: Math.random(),
      depth: ((i * 7) % count) / count,
      life: 16 + Math.random() * 14,
      age: 3 + Math.random() * 10,
    });
    this.words = Array.from({ length: WORD_COUNT }, (_, i) => make(this.randomWord(), i, WORD_COUNT, false))
      .sort((a, b) => a.depth - b.depth);
    this.letters = Array.from({ length: LETTER_COUNT }, (_, i) =>
      make(this.randomWord().charAt(0), i, LETTER_COUNT, true));
  }

  private drift(ctx: CanvasRenderingContext2D, area: Area, item: Drifter, dt: number): void {
    item.age += dt;
    item.y -= dt * (0.006 + item.depth * 0.016);
    item.x -= dt * item.depth * 0.004;
    if (item.age >= item.life || item.y < -0.05) {
      item.age = 0;
      item.y = 0.15 + Math.random() * 0.9;
      item.x = Math.random();
      item.text = item.glow ? this.randomWord().charAt(0) : this.randomWord();
    }
    // Yavaşça belirir ve kaybolur; ortadaki logo ve butonların arkasında daha soluktur.
    const fade = Math.min(1, item.age / 3, (item.life - item.age) / 3);
    const centre = Math.min(1, 0.25 + Math.abs(item.x - 0.5) * 3);
    const alpha = Math.max(0, fade) * centre;
    if (alpha <= 0.01) return;
    const x = area.left + item.x * area.width + this.ease.x * (6 + item.depth * 26);
    const y = area.top + item.y * area.height + this.ease.y * (4 + item.depth * 16);
    const size = item.glow ? 30 + item.depth * 34 : 11 + item.depth * 17;
    ctx.font = `800 ${size}px ${MONO}`;
    if (item.glow) {
      const halo = ctx.createRadialGradient(x, y, 0, x, y, size);
      halo.addColorStop(0, `rgba(240, 190, 100, ${alpha * 0.22})`);
      halo.addColorStop(1, 'rgba(240, 190, 100, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(x - size, y - size, size * 2, size * 2);
      ctx.fillStyle = `rgba(240, 213, 138, ${alpha * 0.45})`;
    } else {
      ctx.fillStyle = item.depth > 0.6 ? COLORS.parchment : COLORS.gold;
      ctx.globalAlpha = alpha * (0.1 + item.depth * 0.22);
    }
    ctx.fillText(item.text, x, y);
    ctx.globalAlpha = 1;
  }

  private light(
    ctx: CanvasRenderingContext2D, area: Area, fx: number, fy: number, rgb: string, alpha: number,
  ): void {
    const x = area.left + area.width * fx;
    const y = area.top + area.height * fy;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, area.width * 0.45);
    glow.addColorStop(0, `rgba(${rgb}, ${alpha})`);
    glow.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(area.left, area.top, area.width, area.height);
  }

  /** Alt kenarda ağır ağır kayan sis. */
  private mist(ctx: CanvasRenderingContext2D, area: Area): void {
    const size = WORLD.height;
    for (let i = 0; i < 4; i++) {
      const x = area.left + (((i * 0.31 + this.time * (0.008 + i * 0.003)) % 1.4) - 0.2) * area.width;
      const y = area.top + area.height - 30 - i * 26;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, 0.24);
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 0.5);
      glow.addColorStop(0, 'rgba(170, 140, 120, 0.1)');
      glow.addColorStop(1, 'rgba(170, 140, 120, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(-size / 2, -size / 2, size, size);
      ctx.restore();
    }
  }
}
