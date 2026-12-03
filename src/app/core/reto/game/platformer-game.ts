import { BaseGame, CANVAS_H, CANVAS_W, GameAction } from './reto-game';
import { Spark, burst, clamp, drawBackdrop, drawChest, drawMage, drawStonePlatform, updateAndDrawSparks } from './draw-utils';

export interface PlatformerParams {
  bgTop: string;
  bgBottom: string;
  platformTop: string;
  build: string;
  buildIdle: string;
  gem: string;
  gapStartX: number;
  gapWidth: number;
  chestX: number;
  gems: { x: number; y: number }[];
}

interface Gem {
  x: number;
  y: number;
  collected: boolean;
}

/** Reto 1 · Plataformas: la energía repara el puente, el mago cruza, recoge gemas y abre el cofre. */
export class PlatformerGame extends BaseGame {
  private readonly floorY = 178;
  private player = { x: 48, y: 142, width: 26, height: 36, vx: 0, vy: 0, onGround: true, facingRight: true };
  private gems: Gem[] = [];
  private sparks: Spark[] = [];

  constructor(private readonly p: PlatformerParams) {
    super();
    this.reset();
  }

  get summary(): string {
    return `recogiste ${this.collected}/${this.gems.length} gemas`;
  }

  get bonusEarned(): boolean {
    return this.collected === this.gems.length;
  }

  private get collected(): number {
    return this.gems.filter((g) => g.collected).length;
  }

  /** Partículas: brotan al crecer la energía y estallan a lo largo del puente al activarlo. */
  override sync(energyPercent: number, unlocked: boolean): void {
    const grew = energyPercent > this.energy;
    const justUnlocked = unlocked && !this.unlocked;
    super.sync(energyPercent, unlocked);

    const { gapStartX, gapWidth } = this.p;
    if (grew) {
      const builtX = gapStartX + (clamp(energyPercent, 0, 100) / 100) * gapWidth;
      burst(this.sparks, builtX, this.floorY + 6, this.p.build, 8);
    }
    if (justUnlocked) {
      for (let x = gapStartX + 13; x < gapStartX + gapWidth; x += 26) {
        burst(this.sparks, x, this.floorY + 4, this.p.build, 6);
      }
    }
  }

  reset(): void {
    this.phase = 'playing';
    this.releaseKeys();
    this.player = { x: 48, y: this.floorY - 36, width: 26, height: 36, vx: 0, vy: 0, onGround: true, facingRight: true };
    this.gems = this.p.gems.map((g) => ({ ...g, collected: false }));
  }

  protected override onPress(action: GameAction, pressed: boolean): void {
    if (pressed && (action === 'up' || action === 'action') && this.player.onGround) {
      this.player.vy = -8.2;
      this.player.onGround = false;
    }
  }

  update(): void {
    if (!this.running) return;
    const pl = this.player;

    const speed = 3.2;
    if (this.keys.right) {
      pl.vx = speed;
      pl.facingRight = true;
    } else if (this.keys.left) {
      pl.vx = -speed;
      pl.facingRight = false;
    } else {
      pl.vx *= 0.72;
    }

    pl.vy += 0.45; // Gravedad
    pl.x += pl.vx;
    pl.y += pl.vy;

    if (pl.x < 10) pl.x = 10;
    if (pl.x > 520) pl.x = 520;

    if (pl.y + pl.height >= this.floorY) {
      pl.y = this.floorY - pl.height;
      pl.vy = 0;
      pl.onGround = true;
    }

    for (const gem of this.gems) {
      if (gem.collected) continue;
      if (Math.hypot(pl.x + pl.width / 2 - gem.x, pl.y + pl.height / 2 - gem.y) < 24) {
        gem.collected = true;
        burst(this.sparks, gem.x, gem.y, this.p.gem, 12);
      }
    }

    if (pl.x + pl.width >= this.p.chestX) {
      this.phase = 'won';
      this.releaseKeys();
    }
  }

  render(ctx: CanvasRenderingContext2D, tick: number): void {
    const p = this.p;
    drawBackdrop(ctx, p.bgTop, p.bgBottom);

    drawStonePlatform(ctx, 0, this.floorY, p.gapStartX, CANVAS_H - this.floorY, p.platformTop);
    const rightX = p.gapStartX + p.gapWidth;
    drawStonePlatform(ctx, rightX, this.floorY, CANVAS_W - rightX, CANVAS_H - this.floorY, p.platformTop);

    this.drawBridge(ctx);

    for (const gem of this.gems) {
      if (gem.collected) continue;
      const floatY = gem.y + Math.sin(tick * 0.08 + gem.x) * 4;
      ctx.save();
      ctx.fillStyle = p.gem;
      ctx.shadowColor = p.gem;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(gem.x, floatY - 9);
      ctx.lineTo(gem.x + 8, floatY);
      ctx.lineTo(gem.x, floatY + 9);
      ctx.lineTo(gem.x - 8, floatY);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    drawChest(ctx, p.chestX, this.floorY - 34, this.phase === 'won');
    drawMage(ctx, this.player.x, this.player.y, this.player.facingRight);
    updateAndDrawSparks(ctx, this.sparks);
  }

  /** El puente se construye con bloques según la energía de la barra. */
  private drawBridge(ctx: CanvasRenderingContext2D): void {
    const { gapStartX, gapWidth } = this.p;
    const y = this.floorY;
    const built = (Math.min(100, Math.max(0, this.energy)) / 100) * gapWidth;

    if (built <= 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.55)';
      ctx.setLineDash([6, 6]);
      ctx.strokeRect(gapStartX + 2, y + 1, gapWidth - 4, 10);
      ctx.restore();
      return;
    }

    const color = this.unlocked ? this.p.build : this.p.buildIdle;
    ctx.save();
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.fillRect(gapStartX, y, built, 12);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(4, 18, 11, 0.45)';
    ctx.lineWidth = 1;
    for (let x = gapStartX; x < gapStartX + built; x += 26) {
      ctx.strokeRect(x, y, 26, 12);
    }
    ctx.restore();
  }
}
