import { COLORS, MONO } from './theme';

interface Particle {
  x: number; y: number; vx: number; vy: number;
  life: number; maxLife: number; size: number; color: string;
  shape: 'dot' | 'paper'; angle: number; spin: number;
}

interface FloatText { x: number; y: number; value: string; color: string; size: number; life: number }

const FLOAT_SECONDS = 1;

export class Effects {
  private particles: Particle[] = [];
  private texts: FloatText[] = [];

  clear(): void {
    this.particles = [];
    this.texts = [];
  }

  sparks(x: number, y: number, count: number): void {
    this.spawn(x, y, count, 110, [COLORS.ember, COLORS.goldLight], 0.3, 'dot', 2);
  }

  /** Kâğıt kareleri ve mürekkep damlaları. */
  burst(x: number, y: number, boss: boolean, big = false): void {
    const count = (big ? 4 : 1) * (12 + Math.floor(Math.random() * 7));
    const paper = boss ? [COLORS.bone, COLORS.blood] : [COLORS.bone, COLORS.gold];
    this.spawn(x, y, count, big ? 440 : 240, paper, big ? 1.3 : 0.75, 'paper', 5);
    this.spawn(x, y, count, big ? 380 : 190, [COLORS.bordeaux, COLORS.gold], big ? 1.2 : 0.6, 'dot', 2.8);
  }

  float(x: number, y: number, value: string, color: string, size = 22): void {
    this.texts.push({ x, y, value, color, size, life: FLOAT_SECONDS });
  }

  update(dt: number): void {
    this.particles = this.particles.filter((p) => (p.life -= dt) > 0);
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      p.angle += p.spin * dt;
    }
    this.texts = this.texts.filter((t) => (t.life -= dt) > 0);
    for (const t of this.texts) t.y -= 48 * dt;
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const p of this.particles) {
      ctx.globalAlpha = Math.min(1, (p.life / p.maxLife) * 1.6);
      ctx.fillStyle = p.color;
      if (p.shape === 'dot') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillRect(-p.size, -p.size, p.size * 2, p.size * 2);
        ctx.strokeStyle = COLORS.umber;
        ctx.lineWidth = 0.8;
        ctx.strokeRect(-p.size, -p.size, p.size * 2, p.size * 2);
        ctx.restore();
      }
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    for (const t of this.texts) {
      ctx.globalAlpha = Math.min(1, t.life * 2);
      ctx.font = `800 ${t.size}px ${MONO}`;
      ctx.lineWidth = 5;
      ctx.strokeStyle = COLORS.night;
      ctx.strokeText(t.value, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.value, t.x, t.y);
    }
    ctx.restore();
  }

  private spawn(
    x: number, y: number, count: number, speed: number, colors: readonly string[],
    life: number, shape: Particle['shape'], size: number,
  ): void {
    for (let i = 0; i < count; i++) {
      const direction = Math.random() * Math.PI * 2;
      const velocity = speed * (0.3 + Math.random() * 0.7);
      this.particles.push({
        x, y, shape, life, maxLife: life,
        color: colors[i % colors.length] ?? COLORS.ink,
        size: size * (0.5 + Math.random() * 0.7),
        vx: Math.cos(direction) * velocity, vy: Math.sin(direction) * velocity - 40,
        angle: Math.random() * Math.PI, spin: (Math.random() - 0.5) * 16,
      });
    }
  }
}
