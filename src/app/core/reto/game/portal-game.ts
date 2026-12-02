import { BaseGame, CANVAS_H, CANVAS_W, GameAction } from './reto-game';
import { FONT, clamp, drawBackdrop, drawChest, drawLabel, drawMage, roundRectPath } from './draw-utils';

type PlatId = 'S' | 'R' | 'B' | 'G';

interface Platform {
  id: PlatId;
  name: string;
  color: string;
  symbol: string;
  x: number;
  w: number;
  y: number;
}

interface Portal {
  from: PlatId;
  x: number;
  to: PlatId;
  /** ¿Acerca al jugador al cofre? Si no, cuenta como portal equivocado. */
  correct: boolean;
}

/**
 * Reto 3 · Portales: cada portal lleva a la plataforma de SU MISMO color. El cofre está en la
 * plataforma verde y hay que encadenar portales para llegar. El área del círculo (pi x radio²)
 * es la energía que abre los portales. Cada color tiene además un símbolo (no depende solo del color).
 */
export class PortalGame extends BaseGame {
  private readonly platforms: Platform[] = [
    { id: 'S', name: 'INICIO', color: '#94a3b8', symbol: '●', x: 10, w: 130, y: 176 },
    { id: 'R', name: 'ROJO', color: '#ef4444', symbol: '▲', x: 170, w: 120, y: 120 },
    { id: 'B', name: 'AZUL', color: '#3b82f6', symbol: '■', x: 310, w: 120, y: 176 },
    { id: 'G', name: 'VERDE', color: '#22c55e', symbol: '★', x: 440, w: 112, y: 108 }
  ];

  private readonly portals: Portal[] = [
    { from: 'S', x: 52, to: 'B', correct: true },
    { from: 'S', x: 100, to: 'R', correct: false },
    { from: 'R', x: 230, to: 'S', correct: false },
    { from: 'B', x: 350, to: 'S', correct: false },
    { from: 'B', x: 398, to: 'G', correct: true }
  ];

  private readonly chestX = 505;

  private px = 40;
  private plat: PlatId = 'S';
  private facingRight = true;
  private tele: { t: number; portal: Portal } | null = null;
  private misses = 0;
  private trips = 0;

  constructor() {
    super();
    this.reset();
  }

  get summary(): string {
    return this.misses === 0
      ? `cruzaste ${this.trips} portales sin equivocarte`
      : `llegaste con ${this.misses} ${this.misses === 1 ? 'portal equivocado' : 'portales equivocados'}`;
  }

  get bonusEarned(): boolean {
    return this.misses === 0;
  }

  reset(): void {
    this.phase = 'playing';
    this.releaseKeys();
    this.px = 40;
    this.plat = 'S';
    this.facingRight = true;
    this.tele = null;
    this.misses = 0;
    this.trips = 0;
  }

  private platformOf(id: PlatId): Platform {
    return this.platforms.find((p) => p.id === id) as Platform;
  }

  private portalColor(p: Portal): string {
    return this.platformOf(p.to).color;
  }

  private nearPortal(): Portal | null {
    return this.portals.find((p) => p.from === this.plat && Math.abs(p.x - this.px) <= 20) ?? null;
  }

  protected override onPress(action: GameAction, pressed: boolean): void {
    if (!pressed || (action !== 'action' && action !== 'up') || this.tele) return;
    const portal = this.nearPortal();
    if (portal) {
      this.tele = { t: 0, portal };
      this.trips++;
      if (!portal.correct) this.misses++;
    }
  }

  update(): void {
    if (!this.running) return;

    if (this.tele) {
      this.tele.t++;
      if (this.tele.t === 18) {
        const dest = this.platformOf(this.tele.portal.to);
        this.plat = dest.id;
        // Aparece en el borde izquierdo, lejos de los portales, para no entrar por accidente
        this.px = dest.x + 16;
      }
      if (this.tele.t >= 36) this.tele = null;
      return;
    }

    const cur = this.platformOf(this.plat);
    if (this.keys.right) {
      this.px += 2.6;
      this.facingRight = true;
    } else if (this.keys.left) {
      this.px -= 2.6;
      this.facingRight = false;
    }
    this.px = clamp(this.px, cur.x + 14, cur.x + cur.w - 14);

    if (this.plat === 'G' && this.px >= this.chestX - 22) {
      this.phase = 'won';
      this.releaseKeys();
    }
  }

  render(ctx: CanvasRenderingContext2D, tick: number): void {
    drawBackdrop(ctx, '#06161f', '#0c2a38');

    for (const p of this.platforms) this.drawPlatform(ctx, p);
    for (const portal of this.portals) this.drawPortal(ctx, portal, tick);

    const goal = this.platformOf('G');
    drawChest(ctx, this.chestX - 2, goal.y - 34, this.phase === 'won');

    this.drawPlayer(ctx);
    this.drawHud(ctx);
  }

  private drawPlatform(ctx: CanvasRenderingContext2D, p: Platform): void {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(p.x, p.y, p.w, 22);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.w, 6);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.strokeRect(p.x, p.y, p.w, 22);

    ctx.font = `bold 10px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(`${p.symbol} ${p.name}`, p.x + p.w / 2, p.y + 15);
  }

  private drawPortal(ctx: CanvasRenderingContext2D, portal: Portal, tick: number): void {
    const plat = this.platformOf(portal.from);
    const cx = portal.x;
    const cy = plat.y - 26;
    const color = this.unlocked ? this.portalColor(portal) : '#64748b';
    // antes de acertar el código, el portal solo "crece" con la energía
    const scale = this.unlocked ? 1 : 0.35 + 0.65 * (clamp(this.energy, 0, 100) / 100);
    const near = this.unlocked && this.phase === 'playing' && this.nearPortal() === portal;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    if (this.unlocked) {
      ctx.shadowColor = color;
      ctx.shadowBlur = near ? 22 : 12;
      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.5)');
      grad.addColorStop(1, color + '33');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 24, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = near ? 5 : 3.5;
    ctx.setLineDash(this.unlocked ? [9, 6] : [4, 5]);
    ctx.lineDashOffset = this.unlocked ? -tick * 0.7 : 0;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 24, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // símbolo del color destino (accesible para quien no distingue colores)
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = this.unlocked ? '#ffffff' : '#94a3b8';
    ctx.fillText(this.platformOf(portal.to).symbol, cx, cy);

    if (near) {
      drawLabel(ctx, 'ESPACIO: entrar', clamp(cx - 48, 4, CANVAS_W - 110), cy - 40, 10, '#fde68a');
    }
  }

  private drawPlayer(ctx: CanvasRenderingContext2D): void {
    const cur = this.platformOf(this.plat);
    let s = 1;
    if (this.tele) {
      s = this.tele.t < 18 ? 1 - this.tele.t / 18 : (this.tele.t - 18) / 18;
    }
    if (s <= 0.02) return;
    ctx.save();
    ctx.translate(this.px, cur.y - 18);
    ctx.scale(s, s);
    drawMage(ctx, -13, -18, this.facingRight);
    ctx.restore();
  }

  private drawHud(ctx: CanvasRenderingContext2D): void {
    drawLabel(ctx, 'Objetivo: llega a la plataforma VERDE ★ y abre el cofre', 8, 14, 12, '#86efac');
    drawLabel(ctx, 'Cada portal te lleva a la plataforma de SU MISMO color', 8, 36, 11, '#e2e8f0');
    if (!this.unlocked) {
      ctx.font = `bold 11px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fca5a5';
      ctx.fillText('Portales apagados', CANVAS_W - 10, CANVAS_H - 12);
    }
    // marco de teletransporte
    if (this.tele) {
      const a = Math.sin((this.tele.t / 36) * Math.PI) * 0.35;
      ctx.fillStyle = `rgba(255, 255, 255, ${a})`;
      roundRectPath(ctx, 0, 0, CANVAS_W, CANVAS_H, 0);
      ctx.fill();
    }
  }
}
