import { BaseGame, CANVAS_H, CANVAS_W } from './reto-game';
import { Spark, burst, clamp, drawBackdrop, drawBar, drawHearts, drawLabel, drawMage, drawStonePlatform, updateAndDrawSparks, FONT } from './draw-utils';

interface Fireball {
  x: number;
  speed: number;
}

/**
 * Reto 2 · Defensa: un enemigo lanza bolas de fuego. El área del triángulo (base x altura / 2)
 * es el tamaño del escudo. Se mantiene ESPACIO para levantarlo: si se usa demasiado seguido
 * se sobrecalienta, así que hay que calcular el momento justo de cada ataque.
 */
export class ShieldGame extends BaseGame {
  private readonly floorY = 178;
  private readonly mageX = 60;
  private readonly shieldBaseX = 88;
  private readonly shieldDepth = 32; // altura = 8 (x4)
  private readonly shieldHalf = 24; // base = 12 (x4) -> 48 px
  private readonly fireY = 152;
  private readonly maxLives = 3;

  /** Cuándo (cuadro) y a qué velocidad sale cada ataque. */
  private readonly schedule = [
    { at: 100, speed: 3.0 },
    { at: 250, speed: 3.4 },
    { at: 390, speed: 3.0 },
    { at: 520, speed: 3.8 },
    { at: 650, speed: 3.2 },
    { at: 790, speed: 3.6 },
    { at: 920, speed: 4.0 },
    { at: 1060, speed: 3.4 }
  ];

  private frame = 0;
  private nextAttack = 0;
  private fireballs: Fireball[] = [];
  private sparks: Spark[] = [];
  private lives = 3;
  private blocked = 0;
  private hits = 0;
  private shieldEnergy = 100;
  private overheated = false;
  private shieldUp = false;
  private hurtFlash = 0;
  private endTimer = 0;

  constructor() {
    super();
    this.reset();
  }

  get summary(): string {
    return `bloqueaste ${this.blocked}/${this.schedule.length} ataques`;
  }

  get bonusEarned(): boolean {
    return this.hits === 0;
  }

  reset(): void {
    this.phase = 'playing';
    this.releaseKeys();
    this.frame = 0;
    this.nextAttack = 0;
    this.fireballs = [];
    this.sparks = [];
    this.lives = this.maxLives;
    this.blocked = 0;
    this.hits = 0;
    this.shieldEnergy = 100;
    this.overheated = false;
    this.shieldUp = false;
    this.hurtFlash = 0;
    this.endTimer = 0;
  }

  update(): void {
    if (!this.running) return;
    this.frame++;
    if (this.hurtFlash > 0) this.hurtFlash--;

    // Escudo: se mantiene con ESPACIO (o ↑); se sobrecalienta si se abusa
    const wants = this.keys.action || this.keys.up;
    if (wants && !this.overheated && this.shieldEnergy > 0) {
      this.shieldUp = true;
      this.shieldEnergy -= 1.1;
      if (this.shieldEnergy <= 0) {
        this.shieldEnergy = 0;
        this.overheated = true;
        this.shieldUp = false;
      }
    } else {
      this.shieldUp = false;
      this.shieldEnergy = Math.min(100, this.shieldEnergy + 0.6);
      if (this.overheated && this.shieldEnergy >= 35) this.overheated = false;
    }

    // El enemigo lanza el siguiente ataque
    while (this.nextAttack < this.schedule.length && this.frame >= this.schedule[this.nextAttack].at) {
      this.fireballs.push({ x: 446, speed: this.schedule[this.nextAttack].speed });
      this.nextAttack++;
    }

    const tipX = this.shieldBaseX + this.shieldDepth;
    for (let i = this.fireballs.length - 1; i >= 0; i--) {
      const fb = this.fireballs[i];
      fb.x -= fb.speed;

      if (this.shieldUp && fb.x <= tipX + 4) {
        this.blocked++;
        burst(this.sparks, tipX + 4, this.fireY, '#fbbf24', 12);
        this.fireballs.splice(i, 1);
      } else if (fb.x <= this.mageX + 24) {
        this.hits++;
        this.lives--;
        this.hurtFlash = 22;
        burst(this.sparks, this.mageX + 20, this.fireY, '#ef4444', 14);
        this.fireballs.splice(i, 1);
        if (this.lives <= 0) {
          this.phase = 'lost';
          this.releaseKeys();
          return;
        }
      }
    }

    // Todos los ataques resueltos: el enemigo huye y se gana
    if (this.nextAttack >= this.schedule.length && this.fireballs.length === 0) {
      this.endTimer++;
      if (this.endTimer > 70) {
        this.phase = 'won';
        this.releaseKeys();
      }
    }
  }

  render(ctx: CanvasRenderingContext2D, tick: number): void {
    drawBackdrop(ctx, '#140d2b', '#231443');
    drawStonePlatform(ctx, 0, this.floorY, CANVAS_W, CANVAS_H - this.floorY, '#a78bfa');

    this.drawEnemy(ctx, tick);

    // Mago (parpadea al recibir daño)
    if (this.hurtFlash === 0 || Math.floor(this.hurtFlash / 3) % 2 === 0) {
      drawMage(ctx, this.mageX, this.floorY - 36, true, !this.shieldUp);
    }
    this.drawShield(ctx);

    // Bolas de fuego
    for (const fb of this.fireballs) {
      const y = this.fireY + Math.sin(tick * 0.3 + fb.x) * 2;
      ctx.save();
      ctx.shadowColor = '#f97316';
      ctx.shadowBlur = 14;
      const grad = ctx.createRadialGradient(fb.x, y, 1, fb.x, y, 11);
      grad.addColorStop(0, '#fff7ed');
      grad.addColorStop(0.5, '#fb923c');
      grad.addColorStop(1, '#dc2626');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(fb.x, y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    updateAndDrawSparks(ctx, this.sparks);
    this.drawHud(ctx);
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, tick: number): void {
    const fleeing = this.endTimer > 0;
    const offset = fleeing ? this.endTimer * 4 : 0;
    const ex = 495 + offset;
    const bob = Math.sin(tick * 0.05) * 3;
    const charging = this.nextAttack < this.schedule.length && this.schedule[this.nextAttack].at - this.frame <= 40 && this.running;

    ctx.save();
    // cuerpo
    ctx.fillStyle = '#6d28d9';
    ctx.beginPath();
    ctx.ellipse(ex, this.floorY - 44 + bob, 36, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a78bfa';
    ctx.beginPath();
    ctx.ellipse(ex + 4, this.floorY - 36 + bob, 22, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    // cuernos y púas
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.moveTo(ex - 22, this.floorY - 84 + bob);
    ctx.lineTo(ex - 14, this.floorY - 108 + bob);
    ctx.lineTo(ex - 6, this.floorY - 84 + bob);
    ctx.moveTo(ex + 6, this.floorY - 86 + bob);
    ctx.lineTo(ex + 16, this.floorY - 110 + bob);
    ctx.lineTo(ex + 24, this.floorY - 84 + bob);
    ctx.fill();
    // ojos
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(ex - 16, this.floorY - 62 + bob, 6, 0, Math.PI * 2);
    ctx.arc(ex + 2, this.floorY - 62 + bob, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(ex - 17, this.floorY - 66 + bob, 3, 8);
    ctx.fillRect(ex + 1, this.floorY - 66 + bob, 3, 8);
    // boca (se enciende antes de lanzar)
    ctx.fillStyle = charging ? '#f97316' : '#1e1b4b';
    ctx.beginPath();
    ctx.ellipse(ex - 30, this.fireY, 9, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    if (charging) {
      const r = 6 + ((40 - (this.schedule[this.nextAttack].at - this.frame)) / 40) * 10;
      ctx.shadowColor = '#f97316';
      ctx.shadowBlur = 16;
      ctx.fillStyle = 'rgba(251, 146, 60, 0.85)';
      ctx.beginPath();
      ctx.arc(ex - 42, this.fireY, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Escudo triangular: base 12 x altura 8 (escala x4). Se "construye" con la energía antes de acertar el código. */
  private drawShield(ctx: CanvasRenderingContext2D): void {
    const cy = this.floorY - 20;
    const x = this.shieldBaseX;
    const scale = this.unlocked ? 1 : clamp(this.energy, 0, 100) / 100;
    const d = this.shieldDepth;
    const h = this.shieldHalf;

    ctx.save();
    if (!this.unlocked) {
      // contorno del escudo roto
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.6)';
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(x, cy - h);
      ctx.lineTo(x + d, cy);
      ctx.lineTo(x, cy + h);
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (scale > 0) {
      const up = this.unlocked && this.shieldUp;
      ctx.globalAlpha = this.unlocked ? (up ? 1 : 0.28) : 0.9;
      ctx.fillStyle = this.unlocked ? (up ? '#c084fc' : '#7c3aed') : '#f59e0b';
      if (up) {
        ctx.shadowColor = '#c084fc';
        ctx.shadowBlur = 18;
      }
      ctx.beginPath();
      ctx.moveTo(x, cy - h * scale);
      ctx.lineTo(x + d * scale, cy);
      ctx.lineTo(x, cy + h * scale);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawHud(ctx: CanvasRenderingContext2D): void {
    drawHearts(ctx, 12, 18, this.lives, this.maxLives);

    // barra del escudo
    ctx.font = `bold 10px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = this.overheated ? '#fca5a5' : '#e2e8f0';
    ctx.fillText(this.overheated ? 'ESCUDO SOBRECARGADO' : 'ENERGÍA DEL ESCUDO', 190, 11);
    drawBar(ctx, 190, 18, 150, 9, this.shieldEnergy, this.overheated ? '#ef4444' : '#a78bfa');

    ctx.textAlign = 'right';
    ctx.fillStyle = '#e2e8f0';
    ctx.font = `bold 12px ${FONT}`;
    ctx.fillText(`Ataques: ${Math.min(this.nextAttack, this.schedule.length)}/${this.schedule.length}`, CANVAS_W - 12, 18);

    if (this.running && this.frame < 90) {
      drawLabel(ctx, 'Mantén ESPACIO para levantar el escudo', 150, 60, 12, '#fde68a');
    }
    if (this.endTimer > 0) {
      drawLabel(ctx, '¡El enemigo huye!', 215, 60, 13, '#86efac');
    }
  }
}
