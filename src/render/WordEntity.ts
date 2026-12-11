import { WORLD, type Word } from '../core/Types';
import { COLORS, MONO } from './theme';

const FLASH_SECONDS = 0.06;
const TILT_SECONDS = 0.18;

/** Bir kelime kartının yalnızca görsel durumu: süzülme, geri tepme, parlama. */
export class WordEntity {
  private flash = 0;
  private recoil = 0;
  private tilt = 0;
  private error = 0;

  constructor(private readonly id: number) {}

  hit(): void {
    this.flash = FLASH_SECONDS;
    this.recoil = TILT_SECONDS;
    this.tilt = ((Math.random() < 0.5 ? -1 : 1) * 3 * Math.PI) / 180;
  }

  miss(): void {
    this.error = 0.2;
  }

  update(dt: number): void {
    this.flash = Math.max(0, this.flash - dt);
    this.recoil = Math.max(0, this.recoil - dt);
    this.error = Math.max(0, this.error - dt);
  }

  bob(time: number): number {
    return Math.sin(time * 2.4 + this.id * 1.7) * 2.5;
  }

  draw(
    ctx: CanvasRenderingContext2D, word: Readonly<Word>,
    active: boolean, frozen: boolean, time: number, scale: number,
    textScale: number, calm: boolean,
  ): void {
    const cell = WORLD.charWidth;
    const width = word.text.length * cell;
    const half = width / 2 + 11;
    const centre = word.x + (width * textScale) / 2;
    const shakeX = this.error > 0 ? Math.sin(this.error * 90) * 4 : 0;

    ctx.save();
    ctx.translate(centre + shakeX, word.y + (calm ? 0 : this.bob(time)));
    ctx.scale(textScale, textScale);
    if (!calm) ctx.rotate(this.tilt * (this.recoil / TILT_SECONDS));

    // Kalın alt kenar: kart yüzü 4px yukarıda duran bir taş gibi.
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
    ctx.shadowBlur = (active ? 16 : 9) * scale;
    ctx.shadowOffsetY = 5 * scale;
    ctx.fillStyle = word.elite ? COLORS.gold : word.isBoss ? COLORS.bordeaux : '#7a6240';
    roundRect(ctx, -half, -19, half * 2, 42, 9);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = frozen ? COLORS.boneFrozen : word.elite ? COLORS.goldLight : COLORS.bone;
    roundRect(ctx, -half, -20, half * 2, 38, 9);
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = this.error > 0 ? COLORS.blood : 'rgba(42, 30, 22, 0.6)';
    ctx.stroke();

    if (active) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = COLORS.ember;
      roundRect(ctx, -half - 3, -23, half * 2 + 6, 49, 12);
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = COLORS.gold;
      roundRect(ctx, -half - 7, -27, half * 2 + 14, 57, 15);
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < word.text.length; i++) {
      const x = -width / 2 + (i + 0.5) * cell;
      const char = word.text.charAt(i);
      const typed = i < word.typed;
      const next = active && i === word.typed;
      if (typed) {
        // Yazılan harf zümrüt mühür olarak basılır.
        ctx.fillStyle = COLORS.olive;
        roundRect(ctx, x - cell / 2 + 0.6, -14, cell - 1.2, 28, 4);
        ctx.fill();
      } else if (next) {
        ctx.fillStyle = 'rgba(176, 42, 47, 0.18)';
        roundRect(ctx, x - cell / 2 - 0.5, -16, cell + 1, 32, 4);
        ctx.fill();
        ctx.fillStyle = COLORS.blood;
        ctx.fillRect(x - cell / 2, 12.5, cell, 3.5);
      }
      ctx.font = `800 ${next ? WORLD.fontSize * 1.2 : WORLD.fontSize}px ${MONO}`;
      ctx.fillStyle = typed ? COLORS.bone : next ? COLORS.blood : COLORS.ink;
      ctx.fillText(char, x, next ? -1 : 0);
    }

    if (this.flash > 0) {
      ctx.globalAlpha = (this.flash / FLASH_SECONDS) * 0.75;
      ctx.fillStyle = COLORS.goldLight;
      roundRect(ctx, -half, -20, half * 2, 38, 9);
      ctx.fill();
    }
    ctx.restore();
  }
}

function roundRect(
  ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number,
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
