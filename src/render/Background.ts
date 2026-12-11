import { WORLD, type ActTheme } from '../core/Types';
import { Scenery, type Area } from './Scenery';
import { COLORS } from './theme';

export type { Area };

const TILE = 384;
/** Act değişirken eski sahneden yenisine geçiş süresi (sn). */
const FADE_SECONDS = 1.6;
const FADE_DELAY = 0.35;

/** Act sahnesi, parşömen dokusu, parçacıklar ve savunma bariyeri. */
export class Background {
  private readonly paper: HTMLCanvasElement = makePaper();
  private pattern: CanvasPattern | null = null;
  private readonly scenery = new Scenery();
  private theme: ActTheme | null = null;
  private previous: ActTheme | null = null;
  private fade = 0;
  private time = 0;
  private danger = 0;

  /** `threat`: hatta en yakın kelimeye göre 0..1 tehlike. */
  update(dt: number, threat: number, theme: ActTheme): void {
    this.time += dt;
    this.danger += (threat - this.danger) * Math.min(1, dt * 6);
    this.scenery.update(dt, theme);
  }

  /** `crossfade`: Act ilerlediyse eski sahne yavaşça solar. `fadeDt` azaltılmış harekette de akar. */
  draw(
    ctx: CanvasRenderingContext2D, area: Area, theme: ActTheme, boss: boolean, crossfade: boolean, fadeDt: number,
  ): void {
    if (theme !== this.theme) {
      this.previous = crossfade ? this.theme : null;
      this.fade = this.previous ? FADE_SECONDS + FADE_DELAY : 0;
      this.theme = theme;
    }
    this.pattern ??= ctx.createPattern(this.paper, 'repeat');
    this.scenery.draw(ctx, area, theme, boss);
    if (this.previous) {
      this.fade -= fadeDt;
      if (this.fade <= 0) this.previous = null;
      else {
        ctx.save();
        ctx.globalAlpha = Math.min(1, this.fade / FADE_SECONDS);
        this.scenery.draw(ctx, area, this.previous, false);
        ctx.restore();
      }
    }
    if (this.pattern) {
      ctx.fillStyle = this.pattern;
      ctx.fillRect(area.left, area.top, area.width, area.height);
    }
    this.scenery.drawParticles(ctx, theme);

    const cx = area.left + area.width / 2;
    const cy = area.top + area.height / 2;
    const radius = Math.hypot(area.width, area.height) / 2;
    const vignette = ctx.createRadialGradient(cx, cy, radius * 0.45, cx, cy, radius);
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
    ctx.fillStyle = vignette;
    ctx.fillRect(area.left, area.top, area.width, area.height);
  }

  /** Çift şeritli rün bariyeri; tehlikede kızıl nabız atar. */
  drawBarrier(ctx: CanvasRenderingContext2D, area: Area, boss: boolean): void {
    const x = WORLD.defenseX;
    const pulse = this.danger * (0.65 + 0.35 * Math.sin(this.time * 7));
    const main = boss || this.danger > 0.05 ? COLORS.blood : COLORS.gold;
    const bottom = area.top + area.height;

    const zone = ctx.createLinearGradient(area.left, 0, x, 0);
    zone.addColorStop(0, `rgba(110, 20, 35, ${0.45 + pulse * 0.4})`);
    zone.addColorStop(1, `rgba(110, 20, 35, ${0.1 + pulse * 0.25})`);
    ctx.fillStyle = zone;
    ctx.fillRect(area.left, area.top, x - area.left, area.height);

    ctx.save();
    if (pulse > 0.02) {
      ctx.shadowColor = COLORS.ember;
      ctx.shadowBlur = 26 * pulse;
    }
    ctx.fillStyle = main;
    ctx.fillRect(x - 3, area.top, 3, area.height);
    ctx.fillRect(x - 19, area.top, 1.5, area.height);
    ctx.strokeStyle = main;
    ctx.lineWidth = 1.6;
    // Şeritlerin arasına dönüşümlü elmas ve çentik rünleri.
    for (let y = Math.floor(area.top / 36) * 36, i = 0; y < bottom; y += 36, i++) {
      ctx.beginPath();
      if (i % 2 === 0) {
        ctx.moveTo(x - 11, y - 8); ctx.lineTo(x - 6, y); ctx.lineTo(x - 11, y + 8);
        ctx.lineTo(x - 16, y); ctx.closePath();
      } else {
        ctx.moveTo(x - 11, y - 7); ctx.lineTo(x - 11, y + 7);
        ctx.moveTo(x - 11, y - 2); ctx.lineTo(x - 6, y - 7);
        ctx.moveTo(x - 11, y + 2); ctx.lineTo(x - 16, y + 7);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** Bir kez üretilen, saydam zemin üzerine tane ve lif dokusu. */
function makePaper(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = TILE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const image = ctx.createImageData(TILE, TILE);
  for (let i = 0; i < image.data.length; i += 4) {
    const dark = Math.random() < 0.55;
    image.data[i] = dark ? 0 : 150;
    image.data[i + 1] = dark ? 0 : 118;
    image.data[i + 2] = dark ? 0 : 84;
    image.data[i + 3] = Math.random() * 24;
  }
  ctx.putImageData(image, 0, 0);
  ctx.strokeStyle = 'rgba(170, 130, 85, 0.06)';
  for (let i = 0; i < 260; i++) {
    const x = Math.random() * TILE;
    const y = Math.random() * TILE;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 6, y + (Math.random() - 0.5) * 6, x + 6 + Math.random() * 12, y + (Math.random() - 0.5) * 5);
    ctx.stroke();
  }
  return canvas;
}
