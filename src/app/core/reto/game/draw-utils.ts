import { CANVAS_H, CANVAS_W } from './reto-game';

export const FONT = '"Plus Jakarta Sans", "Segoe UI", sans-serif';

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function drawBackdrop(ctx: CanvasRenderingContext2D, top: string, bottom: string): void {
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  ctx.fillStyle = 'rgba(0, 210, 255, 0.28)';
  for (let i = 0; i < 18; i++) {
    ctx.fillRect((i * 73) % CANVAS_W, (i * 41) % 130, 2, 2);
  }
}

export function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function drawStonePlatform(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, top: string): void {
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = top;
  ctx.fillRect(x, y, w, 6);
  ctx.strokeStyle = '#0f172a';
  ctx.strokeRect(x, y, w, h);
}

export function drawChest(ctx: CanvasRenderingContext2D, x: number, y: number, opened: boolean): void {
  ctx.fillStyle = '#92400e';
  ctx.fillRect(x, y + 10, 44, 24);
  ctx.fillStyle = opened ? '#fde047' : '#b45309';
  ctx.fillRect(x - 2, opened ? y : y + 4, 48, 10);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y + 10, 44, 24);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(x + 18, y + 15, 8, 8);
}

/** Mago del juego. (x, y) es la esquina superior izquierda de su caja de 26x36. */
export function drawMage(ctx: CanvasRenderingContext2D, x: number, y: number, facingRight: boolean, showStaff = true): void {
  ctx.fillStyle = '#3b82f6';
  ctx.fillRect(x + 4, y + 16, 18, 20);
  ctx.fillStyle = '#fed7aa';
  ctx.fillRect(x + 6, y + 6, 14, 11);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(facingRight ? x + 14 : x + 8, y + 10, 3, 3);
  ctx.fillStyle = '#7c3aed';
  ctx.beginPath();
  ctx.moveTo(x + 13, y - 8);
  ctx.lineTo(x + 26, y + 7);
  ctx.lineTo(x, y + 7);
  ctx.closePath();
  ctx.fill();
  if (showStaff) {
    const staffX = facingRight ? x + 25 : x - 2;
    ctx.fillStyle = '#a16207';
    ctx.fillRect(staffX, y + 8, 3, 26);
    ctx.fillStyle = '#00d2ff';
    ctx.beginPath();
    ctx.arc(staffX + 1.5, y + 7, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawHearts(ctx: CanvasRenderingContext2D, x: number, y: number, lives: number, max: number): void {
  ctx.font = `bold 17px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  for (let i = 0; i < max; i++) {
    ctx.fillStyle = i < lives ? '#f43f5e' : 'rgba(148, 163, 184, 0.35)';
    ctx.fillText('♥', x + i * 20, y);
  }
}

export function drawBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  percent: number,
  color: string
): void {
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  roundRectPath(ctx, x, y, w, h, h / 2);
  ctx.fill();
  const fill = (w - 2) * clamp(percent, 0, 100) / 100;
  if (fill > 0) {
    ctx.fillStyle = color;
    roundRectPath(ctx, x + 1, y + 1, Math.max(fill, h - 2), h - 2, (h - 2) / 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.lineWidth = 1;
  roundRectPath(ctx, x, y, w, h, h / 2);
  ctx.stroke();
}

/** Divide un texto en líneas que caben en maxWidth. */
export function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let current = '';
  for (const word of text.split(' ')) {
    const test = current ? current + ' ' + word : word;
    if (current && ctx.measureText(test).width > maxWidth) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/** Texto con una "pastilla" oscura detrás para que se lea sobre cualquier fondo. */
export function drawLabel(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size = 12, color = '#e2e8f0'): void {
  ctx.font = `bold ${size}px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width + 14;
  ctx.fillStyle = 'rgba(6, 9, 14, 0.72)';
  roundRectPath(ctx, x, y - size / 2 - 4, w, size + 8, 6);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.fillText(text, x + 7, y);
}

export interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

export function burst(sparks: Spark[], x: number, y: number, color: string, count = 10): void {
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count;
    const s = 1.2 + (i % 3) * 0.8;
    sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 22 + (i % 4) * 4, color });
  }
}

export function updateAndDrawSparks(ctx: CanvasRenderingContext2D, sparks: Spark[]): void {
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.x += s.vx;
    s.y += s.vy;
    s.life--;
    if (s.life <= 0) {
      sparks.splice(i, 1);
      continue;
    }
    ctx.globalAlpha = Math.min(1, s.life / 14);
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x - 1.5, s.y - 1.5, 3, 3);
  }
  ctx.globalAlpha = 1;
}
