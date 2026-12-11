import { COLORS } from './theme';

interface Beam { x: number; y: number; bend: number; age: number }

const BEAM_SECONDS = 0.12;
export const QUILL_X = 70;
const HOME_X = QUILL_X;
const HOME_Y = 396;
const NIB = 48;

/** Oyuncunun temsili: rün çemberi içinde altın uçlu divit ve attığı mürekkep ışınları. */
export class Quill {
  private y = HOME_Y;
  private angle = 0;
  private kick = 0;
  private time = 0;
  private beams: Beam[] = [];

  get height(): number {
    return this.y;
  }

  fire(x: number, y: number): void {
    this.beams.push({ x, y, bend: (Math.random() - 0.5) * 90, age: 0 });
    this.kick = 1;
  }

  update(dt: number, target: { x: number; y: number } | null): void {
    this.time += dt;
    this.kick = Math.max(0, this.kick - dt * 9);
    const ease = 1 - Math.exp(-dt * 12);
    this.y += ((target?.y ?? HOME_Y) - this.y) * ease;
    const goal = target ? Math.atan2(target.y - this.y, target.x - HOME_X) : Math.sin(this.time * 0.9) * 0.12;
    this.angle += (goal - this.angle) * ease;
    for (const beam of this.beams) beam.age += dt;
    this.beams = this.beams.filter((b) => b.age < BEAM_SECONDS);
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.translate(HOME_X, this.y);
    this.drawCircle(ctx);
    ctx.rotate(this.angle);
    ctx.translate(-this.kick * 6, 0);
    this.drawPen(ctx);
    ctx.restore();
    this.drawBeams(ctx);
  }

  private drawCircle(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = 'rgba(42, 30, 22, 0.92)';
    ctx.beginPath();
    ctx.arc(0, 0, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.save();
    ctx.rotate(this.time * 0.5);
    ctx.strokeStyle = COLORS.gold;
    ctx.setLineDash([10, 7]);
    ctx.beginPath();
    ctx.arc(0, 0, 33, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.rotate(-this.time * 0.9);
    ctx.lineWidth = 1.2;
    // İki iç içe kare: sekiz köşeli rün yıldızı.
    for (let i = 0; i < 2; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.strokeRect(-18, -18, 36, 36);
    }
    ctx.restore();
  }

  private drawPen(ctx: CanvasRenderingContext2D): void {
    // Tüy
    ctx.fillStyle = COLORS.parchment;
    ctx.strokeStyle = COLORS.umber;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.quadraticCurveTo(-20, -20, -54, -9);
    ctx.lineTo(-42, -3);
    ctx.lineTo(-56, 3);
    ctx.quadraticCurveTo(-24, 17, 2, 0);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-50, -2);
    ctx.lineTo(6, 0);
    ctx.stroke();
    // Altın uç
    const gold = ctx.createLinearGradient(0, -12, 0, 12);
    gold.addColorStop(0, COLORS.goldLight);
    gold.addColorStop(1, COLORS.gold);
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.moveTo(NIB, 0);
    ctx.lineTo(18, -11);
    ctx.lineTo(2, -6);
    ctx.lineTo(2, 6);
    ctx.lineTo(18, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(NIB, 0);
    ctx.lineTo(23, 0);
    ctx.stroke();
    ctx.fillStyle = COLORS.ink;
    ctx.beginPath();
    ctx.arc(20, 0, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawBeams(ctx: CanvasRenderingContext2D): void {
    const x0 = HOME_X + Math.cos(this.angle) * NIB;
    const y0 = this.y + Math.sin(this.angle) * NIB;
    ctx.save();
    ctx.lineCap = 'round';
    for (const beam of this.beams) {
      // Uç ilk 35ms'de hedefe ulaşır, ardından iz söner.
      const head = Math.min(1, beam.age / 0.035);
      const cx = (x0 + beam.x) / 2;
      const cy = (y0 + beam.y) / 2 + beam.bend;
      const mx = x0 + (cx - x0) * head;
      const my = y0 + (cy - y0) * head;
      const ex = (1 - head) ** 2 * x0 + 2 * (1 - head) * head * cx + head ** 2 * beam.x;
      const ey = (1 - head) ** 2 * y0 + 2 * (1 - head) * head * cy + head ** 2 * beam.y;
      ctx.globalAlpha = 1 - beam.age / BEAM_SECONDS;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(mx, my, ex, ey);
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.strokeStyle = COLORS.bone;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
    ctx.restore();
  }
}

