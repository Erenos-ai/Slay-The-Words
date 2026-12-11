import { actForStage } from '../core/run/acts';
import { WORLD, type GameEvent, type GameView, type Settings, type UnitKind } from '../core/Types';
import { Background, type Area } from './Background';
import { bossAnchor, drawBarrage, drawBoss, drawTether, type BossFx } from './Boss';
import { MenuScene } from './MenuScene';
import { drawFallen, drawSoldier } from './Soldier';
import { Effects } from './Effects';
import { Quill, QUILL_X } from './Quill';
import { COLORS } from './theme';
import { WordEntity } from './WordEntity';

/** Askerin kelime kartının sağ ucuna uzaklığı. */
const UNIT_OFFSET = 30;
const FALL_SECONDS = 0.55;

/** Yalnızca okur: görsel durumu (parçacık, sarsıntı, kart animasyonları) kendi içinde tutar. */
export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly background = new Background();
  private readonly effects = new Effects();
  private readonly quill = new Quill();
  private readonly entities = new Map<number, WordEntity>();
  private time = 0;
  private fallen: { kind: UnitKind; x: number; y: number; t: number }[] = [];
  private readonly bossFx: BossFx = { hit: 0, cast: 0, guard: 0 };
  private readonly menu = new MenuScene();
  /** Sahnede son görülen Act; yalnızca ileri geçişte yumuşak solma yapılır. */
  private stage = 0;
  private crossfade = false;
  private shake = 0;
  private flash = 0;
  private scale = 1;
  private offsetX = 0;
  private offsetY = 0;
  private dpr = 1;
  private width: number = WORLD.minWidth;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly settings: Readonly<Settings>) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D desteklenmiyor');
    this.ctx = ctx;
    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('pointermove', (e) => this.menu.setPointer(
      (e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1,
    ));
  }

  /** Çözünürlük ayarı değişince çağrılır. */
  refresh(): void {
    this.resize();
  }

  /** Pencere oranına uyan dünya genişliği; main bunu motora iletir. */
  get worldWidth(): number {
    return this.width;
  }

  /** DOM arayüzünün dünyayla aynı ölçekte durması için (CSS pikseli). */
  get layout(): { scale: number; top: number } {
    return { scale: this.scale / this.dpr, top: this.offsetY / this.dpr };
  }

  handle(event: GameEvent): void {
    switch (event.type) {
      case 'keyHit': {
        const entity = this.entity(event.wordId);
        const y = event.y + entity.bob(this.time);
        entity.hit();
        this.quill.fire(event.x, y);
        this.effects.sparks(event.x, y, this.settings.reducedMotion ? 2 : 6);
        if (event.combo === 10 || event.combo % 25 === 0) {
          this.effects.float(event.x, y - 42, `✦ ×${event.combo}`, COLORS.goldLight, 30);
        }
        break;
      }
      case 'keyMiss':
        if (event.wordId !== null) this.entity(event.wordId).miss();
        this.effects.float(QUILL_X, this.quill.height - 52, '✕', COLORS.ember, 26);
        break;
      case 'wordComplete':
        this.fallen.push({ kind: event.unit, x: event.unitX, y: event.y, t: 0 });
        if (event.isBoss) {
          // Kopan güç boss'a çarpar.
          const target = bossAnchor(this.width);
          this.bossFx.hit = 0.25;
          this.effects.sparks(target.x - 30, target.y - 40, this.settings.reducedMotion ? 3 : 14);
        }
        if (!this.settings.reducedMotion) this.effects.burst(event.x, event.y, event.isBoss);
        if (event.score > 0) {
          this.effects.float(event.x, event.y - 18, `+${event.score}`, COLORS.bone);
          if (event.combo >= 10) {
            const color = event.combo >= 25 ? COLORS.ember : COLORS.gold;
            this.effects.float(event.x, event.y - 44, `🔥 x${event.combo}`, color, 18);
          }
        }
        break;
      case 'damage':
        this.shake = event.shielded ? 5 : 14;
        this.flash = event.shielded ? 0.3 : 1;
        break;
      case 'bossDefeated':
        if (!this.settings.reducedMotion) this.effects.burst(bossAnchor(this.width).x - 60, 330, true, true);
        this.effects.float(this.width / 2, 260, `+${event.score}`, COLORS.goldLight, 40);
        this.shake = 18;
        break;
      case 'bossAttack':
        this.bossFx.cast = 0.45;
        break;
      case 'bossGuard':
        this.bossFx.guard = 0.35;
        if (event.broken) this.shake = 12;
        break;
      case 'bossPhase':
        this.shake = 14;
        this.flash = 0.6;
        break;
      case 'waveStart':
        this.effects.clear();
        this.entities.clear();
        if (event.wave === 1) this.fallen = [];
        break;
    }
  }

  draw(view: GameView, dt: number): void {
    const { ctx } = this;
    const running = view.phase === 'playing';
    const target = view.words.find((w) => w.id === view.targetId) ?? null;
    this.advance(view, running ? dt : 0, dt, target);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const jitter = running && this.settings.screenShake && !this.settings.reducedMotion ? this.shake : 0;
    ctx.setTransform(
      this.scale, 0, 0, this.scale,
      this.offsetX + (Math.random() - 0.5) * jitter * this.scale,
      this.offsetY + (Math.random() - 0.5) * jitter * this.scale,
    );

    const area = this.visible();
    const calm = this.settings.reducedMotion;
    if (view.phase === 'menu') {
      this.stage = 0;
      this.menu.draw(ctx, area, this.settings.lang, dt, calm);
      return;
    }
    const boss = view.boss !== null;
    const { theme } = actForStage(view.stage);
    if (view.stage !== this.stage) {
      this.crossfade = this.stage > 0 && view.stage > this.stage;
      this.stage = view.stage;
    }
    this.background.draw(ctx, area, theme, boss, this.crossfade, dt);
    // Harita ve karşılaşma ekranlarında yalnızca Act sahnesi görünür.
    if (!view.inCombat && view.phase !== 'gameOver') return;
    this.background.drawBarrier(ctx, area, boss);
    this.quill.draw(ctx);

    // Kilitli kart en üstte çizilir.
    const frozen = view.frozenFor > 0;
    if (view.boss) {
      drawBarrage(ctx, view.boss, this.width, this.time, calm);
      drawBoss(ctx, view.boss, this.width, this.time, this.bossFx, calm);
    }
    for (const body of this.fallen) {
      drawFallen(ctx, theme.id, body.kind, body.x, body.y, view.textScale, calm ? 1 : body.t / FALL_SECONDS);
    }
    // Askerler kartların altında kalır: kelime hiçbir zaman örtülmez.
    for (const word of view.words) {
      const x = word.x + (word.text.length * WORLD.charWidth + UNIT_OFFSET) * view.textScale;
      if (view.boss) drawTether(ctx, view.boss.id, this.width, x, word.y, this.time);
      const march = calm || frozen ? 0 : this.time * word.speed * 0.16 + word.id;
      drawSoldier(ctx, theme.id, word.unit, x, word.y, view.textScale, march);
    }
    for (const word of [...view.words.filter((w) => w !== target), ...(target ? [target] : [])]) {
      this.entity(word.id).draw(
        ctx, word, word === target, frozen, this.time, this.scale, view.textScale, calm,
      );
    }
    if (view.stats.fogged) this.drawFog(area);
    this.effects.draw(ctx);
    this.drawDamage(area);
  }

  /** `simDt` oyun durunca 0 olur; arka plan `dt` ile akmaya devam eder. */
  private advance(
    view: GameView, simDt: number, dt: number, target: { x: number; y: number } | null,
  ): void {
    const nearest = view.phase === 'menu'
      ? Infinity
      : Math.min(...view.words.map((w) => w.x - WORLD.defenseX));
    const threat = nearest < WORLD.dangerRange ? 1 - (Math.max(0, nearest) / WORLD.dangerRange) * 0.6 : 0;
    this.background.update(this.settings.reducedMotion ? 0 : dt, threat, actForStage(view.stage).theme);
    this.time += simDt;
    this.shake = Math.max(0, this.shake - simDt * 45);
    this.flash = Math.max(0, this.flash - simDt * 1.8);
    this.effects.update(simDt);
    for (const key of ['hit', 'cast', 'guard'] as const) this.bossFx[key] = Math.max(0, this.bossFx[key] - simDt);
    for (const body of this.fallen) body.t += simDt;
    this.fallen = this.fallen.filter((body) => body.t < FALL_SECONDS);
    this.quill.update(simDt, target);
    for (const entity of this.entities.values()) entity.update(simDt);
    if (this.entities.size > view.words.length + 8) {
      const alive = new Set(view.words.map((w) => w.id));
      for (const id of this.entities.keys()) if (!alive.has(id)) this.entities.delete(id);
    }
  }

  private entity(id: number): WordEntity {
    let entity = this.entities.get(id);
    if (!entity) {
      entity = new WordEntity(id);
      this.entities.set(id, entity);
    }
    return entity;
  }

  private resize(): void {
    this.dpr = (window.devicePixelRatio || 1) * this.settings.renderScale;
    this.canvas.width = Math.round(window.innerWidth * this.dpr);
    this.canvas.height = Math.round(window.innerHeight * this.dpr);
    const aspect = this.canvas.width / Math.max(1, this.canvas.height);
    this.width = Math.round(Math.min(WORLD.maxWidth, Math.max(WORLD.minWidth, WORLD.height * aspect)));
    this.scale = Math.min(this.canvas.width / this.width, this.canvas.height / WORLD.height);
    this.offsetX = (this.canvas.width - this.width * this.scale) / 2;
    this.offsetY = (this.canvas.height - WORLD.height * this.scale) / 2;
  }

  /** Pencerenin tamamını dünya koordinatlarında verir (kenar boşlukları dahil). */
  private visible(): Area {
    return {
      left: -this.offsetX / this.scale,
      top: -this.offsetY / this.scale,
      width: this.canvas.width / this.scale,
      height: this.canvas.height / this.scale,
    };
  }

  private drawFog(area: Area): void {
    const { ctx } = this;
    const start = WORLD.defenseX + (this.width - WORLD.defenseX) * WORLD.fogStart;
    const gradient = ctx.createLinearGradient(start, 0, start + 50, 0);
    gradient.addColorStop(0, 'rgba(43, 37, 32, 0)');
    gradient.addColorStop(1, COLORS.fog);
    ctx.fillStyle = gradient;
    ctx.fillRect(start, area.top, 50, area.height);
    ctx.fillStyle = COLORS.fog;
    ctx.fillRect(start + 50, area.top, area.left + area.width - start - 50, area.height);
  }

  private drawDamage(area: Area): void {
    if (this.flash <= 0) return;
    const { ctx } = this;
    const cx = this.width / 2;
    const cy = WORLD.height / 2;
    const gradient = ctx.createRadialGradient(cx, cy, 220, cx, cy, this.width * 0.65);
    gradient.addColorStop(0, 'rgba(150, 24, 34, 0)');
    gradient.addColorStop(1, `rgba(150, 24, 34, ${0.7 * this.flash})`);
    ctx.fillStyle = gradient;
    ctx.fillRect(area.left, area.top, area.width, area.height);
  }
}
