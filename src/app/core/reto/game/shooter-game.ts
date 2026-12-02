import { BaseGame, CANVAS_H, CANVAS_W, GameAction } from './reto-game';
import { FONT, Spark, burst, clamp, drawBackdrop, drawHearts, drawLabel, drawMage, drawStonePlatform, updateAndDrawSparks } from './draw-utils';

interface Orb {
  x: number;
  lane: number;
}

interface Bug {
  x: number;
  lane: number;
  hp: number;
  maxHp: number;
  speed: number;
  label: string;
}

/**
 * Reto 5 · Tiro: el mago lanza esferas de energía a los "bugs" que vienen caminando por 3 carriles.
 * ↑/↓ cambia de carril y ESPACIO lanza una esfera. Si un bug llega al mago, pierde una vida.
 */
export class ShooterGame extends BaseGame {
  private readonly lanesY = [74, 124, 174];
  private readonly mageX = 44;
  private readonly maxLives = 3;
  private readonly cooldownFrames = 16;

  /** Oleada: cuándo sale cada bug, en qué carril, cuántos golpes aguanta y qué tan rápido va. */
  private readonly wave = [
    { at: 60, lane: 1, hp: 1, speed: 0.9, label: 'null' },
    { at: 150, lane: 0, hp: 1, speed: 1.0, label: '404' },
    { at: 240, lane: 2, hp: 1, speed: 1.0, label: 'NaN' },
    { at: 330, lane: 1, hp: 2, speed: 0.9, label: 'Error' },
    { at: 410, lane: 0, hp: 1, speed: 1.2, label: 'bug' },
    { at: 480, lane: 2, hp: 2, speed: 1.0, label: '404' },
    { at: 560, lane: 1, hp: 1, speed: 1.3, label: 'NaN' },
    { at: 630, lane: 0, hp: 2, speed: 1.1, label: 'null' },
    { at: 700, lane: 2, hp: 1, speed: 1.3, label: 'bug' },
    { at: 780, lane: 1, hp: 3, speed: 0.8, label: 'Error' },
    { at: 860, lane: 0, hp: 2, speed: 1.2, label: 'NaN' },
    { at: 930, lane: 2, hp: 2, speed: 1.2, label: '404' }
  ];

  private frame = 0;
  private nextSpawn = 0;
  private lane = 1;
  private mageY = 124;
  private cooldown = 0;
  private orbs: Orb[] = [];
  private bugs: Bug[] = [];
  private sparks: Spark[] = [];
  private lives = 3;
  private defeated = 0;
  private escaped = 0;
  private livesLost = 0;
  private hurtFlash = 0;
  private endTimer = 0;

  constructor() {
    super();
    this.reset();
  }

  get summary(): string {
    return `derrotaste ${this.defeated}/${this.wave.length} bugs`;
  }

  get bonusEarned(): boolean {
    return this.livesLost === 0;
  }

  reset(): void {
    this.phase = 'playing';
    this.releaseKeys();
    this.frame = 0;
    this.nextSpawn = 0;
    this.lane = 1;
    this.mageY = this.lanesY[1];
    this.cooldown = 0;
    this.orbs = [];
    this.bugs = [];
    this.sparks = [];
    this.lives = this.maxLives;
    this.defeated = 0;
    this.escaped = 0;
    this.livesLost = 0;
    this.hurtFlash = 0;
    this.endTimer = 0;
  }

  protected override onPress(action: GameAction, pressed: boolean): void {
    if (!pressed) return;
    if (action === 'up') this.lane = clamp(this.lane - 1, 0, 2);
    else if (action === 'down') this.lane = clamp(this.lane + 1, 0, 2);
  }

  update(): void {
    if (!this.running) return;
    this.frame++;
    if (this.hurtFlash > 0) this.hurtFlash--;
    if (this.cooldown > 0) this.cooldown--;

    // El mago se desliza hacia su carril
    this.mageY += (this.lanesY[this.lane] - this.mageY) * 0.3;

    // Lanzar esfera (mantener ESPACIO dispara en ráfaga)
    if (this.keys.action && this.cooldown === 0) {
      this.orbs.push({ x: this.mageX + 34, lane: this.lane });
      this.cooldown = this.cooldownFrames;
    }

    // Salen los bugs de la oleada
    while (this.nextSpawn < this.wave.length && this.frame >= this.wave[this.nextSpawn].at) {
      const w = this.wave[this.nextSpawn];
      this.bugs.push({ x: CANVAS_W + 20, lane: w.lane, hp: w.hp, maxHp: w.hp, speed: w.speed, label: w.label });
      this.nextSpawn++;
    }

    for (const orb of this.orbs) orb.x += 6.5;
    this.orbs = this.orbs.filter((o) => o.x < CANVAS_W + 20);

    // Impactos de esferas contra bugs
    for (const orb of [...this.orbs]) {
      const bug = this.bugs.find((b) => b.lane === orb.lane && Math.abs(b.x - orb.x) < 22);
      if (!bug) continue;
      bug.hp--;
      this.orbs.splice(this.orbs.indexOf(orb), 1);
      burst(this.sparks, orb.x, this.lanesY[orb.lane], '#e879f9', 8);
      if (bug.hp <= 0) {
        this.defeated++;
        burst(this.sparks, bug.x, this.lanesY[bug.lane], '#86efac', 16);
        this.bugs.splice(this.bugs.indexOf(bug), 1);
      }
    }

    // Bugs que llegan hasta el mago
    for (const bug of [...this.bugs]) {
      bug.x -= bug.speed;
      if (bug.x <= this.mageX + 30) {
        this.bugs.splice(this.bugs.indexOf(bug), 1);
        this.escaped++;
        this.lives--;
        this.livesLost++;
        this.hurtFlash = 22;
        burst(this.sparks, this.mageX + 20, this.lanesY[bug.lane], '#ef4444', 14);
        if (this.lives <= 0) {
          this.phase = 'lost';
          this.releaseKeys();
          return;
        }
      }
    }

    if (this.nextSpawn >= this.wave.length && this.bugs.length === 0) {
      this.endTimer++;
      if (this.endTimer > 50) {
        this.phase = 'won';
        this.releaseKeys();
      }
    }
  }

  render(ctx: CanvasRenderingContext2D, tick: number): void {
    drawBackdrop(ctx, '#0b0b24', '#1a1240');
    drawStonePlatform(ctx, 0, 206, CANVAS_W, CANVAS_H - 206, '#f472b6');

    // carriles
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    for (const y of this.lanesY) {
      ctx.beginPath();
      ctx.moveTo(0, y + 22);
      ctx.lineTo(CANVAS_W, y + 22);
      ctx.stroke();
    }

    for (const bug of this.bugs) this.drawBug(ctx, bug, tick);

    // mago
    if (this.hurtFlash === 0 || Math.floor(this.hurtFlash / 3) % 2 === 0) {
      drawMage(ctx, this.mageX - 8, this.mageY - 18, true);
    }

    // esfera "cargada" en el bastón (aparece al recargar)
    if (this.unlocked && this.cooldown === 0) {
      this.drawOrb(ctx, this.mageX + 20, this.mageY - 12, 4, tick);
    }

    for (const orb of this.orbs) this.drawOrb(ctx, orb.x, this.lanesY[orb.lane], 9, tick);

    updateAndDrawSparks(ctx, this.sparks);
    this.drawHud(ctx);
  }

  private drawOrb(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, tick: number): void {
    ctx.save();
    ctx.shadowColor = '#e879f9';
    ctx.shadowBlur = 16;
    const radius = r + Math.sin(tick * 0.4) * 0.8;
    const grad = ctx.createRadialGradient(x - r / 3, y - r / 3, 1, x, y, radius);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.5, '#e879f9');
    grad.addColorStop(1, '#a21caf');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawBug(ctx: CanvasRenderingContext2D, bug: Bug, tick: number): void {
    const y = this.lanesY[bug.lane];
    const x = bug.x;
    const walk = Math.sin(tick * 0.3 + bug.x * 0.05);

    ctx.save();
    // patas
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 9, y + 8);
      ctx.lineTo(x + i * 9 + walk * 4 * (i || 1), y + 20);
      ctx.stroke();
    }
    // cuerpo
    ctx.fillStyle = bug.maxHp >= 3 ? '#be185d' : bug.maxHp === 2 ? '#7c3aed' : '#16a34a';
    ctx.beginPath();
    ctx.ellipse(x, y, 20, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.beginPath();
    ctx.ellipse(x + 3, y - 4, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // ojos y antenas
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(x - 9, y - 3, 4, 0, Math.PI * 2);
    ctx.arc(x - 1, y - 3, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x - 11, y - 4, 3, 3);
    ctx.fillRect(x - 3, y - 4, 3, 3);
    ctx.strokeStyle = '#14532d';
    ctx.beginPath();
    ctx.moveTo(x - 10, y - 13);
    ctx.lineTo(x - 16, y - 24);
    ctx.moveTo(x - 2, y - 13);
    ctx.lineTo(x - 4, y - 24);
    ctx.stroke();
    ctx.restore();

    // etiqueta de error y barra de vida
    ctx.font = `bold 9px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(bug.label, x, y + 30);
    if (bug.maxHp > 1) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(x - 15, y - 33, 30, 5);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(x - 14, y - 32, 28 * (bug.hp / bug.maxHp), 3);
    }
  }

  private drawHud(ctx: CanvasRenderingContext2D): void {
    drawHearts(ctx, 12, 18, this.lives, this.maxLives);
    ctx.font = `bold 12px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(`Bugs: ${this.defeated}/${this.wave.length}`, CANVAS_W - 12, 18);

    if (this.running && this.frame < 110) {
      drawLabel(ctx, '↑ ↓ cambian de carril · ESPACIO lanza una esfera', 120, 44, 12, '#fde68a');
    }
    if (this.endTimer > 0) {
      drawLabel(ctx, '¡Todos los bugs eliminados!', 190, 60, 13, '#86efac');
    }
  }
}
