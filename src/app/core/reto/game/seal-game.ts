import { BaseGame, CANVAS_H, CANVAS_W, GameAction } from './reto-game';
import { FONT, clamp, drawBackdrop, drawStonePlatform, drawLabel, roundRectPath, wrapText } from './draw-utils';

interface Seal {
  title: string;
  prompt: string;
  options: number[];
  correct: number;
  /** Pista que se muestra al equivocarse. */
  hint: string;
}

/**
 * Reto 4 · Sellos del cofre: el cofre se sella con 4 candados. El pergamino da las instrucciones
 * y cada candado pide un dato del prisma rectangular (el primero, el volumen que calculó la función).
 */
export class SealGame extends BaseGame {
  private readonly seals: Seal[] = [
    {
      title: 'Sello del TAMAÑO',
      prompt: '¿Cuánto vale el volumen de tu cofre? Es el número que devolvió tu función.',
      options: [12, 60, 64],
      correct: 60,
      hint: 'Es el resultado de largo × ancho × alto: 4 × 3 × 5.'
    },
    {
      title: 'Sello de las CARAS',
      prompt: '¿Cuántas caras (lados planos) tiene un prisma rectangular?',
      options: [8, 4, 6],
      correct: 6,
      hint: 'Cuenta: arriba, abajo, frente, atrás, izquierda y derecha.'
    },
    {
      title: 'Sello de las ARISTAS',
      prompt: '¿Cuántas aristas (bordes) tiene el prisma?',
      options: [12, 8, 6],
      correct: 12,
      hint: '4 bordes arriba, 4 abajo y 4 que los unen: 12 en total.'
    },
    {
      title: 'Sello de los VÉRTICES',
      prompt: '¿Cuántos vértices (esquinas) tiene el prisma?',
      options: [6, 8, 12],
      correct: 8,
      hint: '4 esquinas arriba y 4 abajo.'
    }
  ];

  private current = 0;
  private selected = 1;
  private mistakes = 0;
  private message = '';
  private messageOk = false;
  private messageTimer = 0;
  private shake = 0;
  private openTimer = 0;

  constructor() {
    super();
    this.reset();
  }

  get summary(): string {
    return this.mistakes === 0
      ? 'abriste los 4 sellos sin cometer errores'
      : `abriste los 4 sellos con ${this.mistakes} ${this.mistakes === 1 ? 'error' : 'errores'}`;
  }

  get bonusEarned(): boolean {
    return this.mistakes === 0;
  }

  reset(): void {
    this.phase = 'playing';
    this.releaseKeys();
    this.current = 0;
    this.selected = 1;
    this.mistakes = 0;
    this.message = '';
    this.messageTimer = 0;
    this.shake = 0;
    this.openTimer = 0;
  }

  // Posiciones de los botones de opción (las usan el dibujo y el puntero)
  private optionRect(i: number): { x: number; y: number; w: number; h: number } {
    return { x: 222 + i * 108, y: 164, w: 98, h: 36 };
  }

  protected override onPress(action: GameAction, pressed: boolean): void {
    if (!pressed || this.openTimer > 0) return;
    if (action === 'left') this.selected = clamp(this.selected - 1, 0, 2);
    else if (action === 'right') this.selected = clamp(this.selected + 1, 0, 2);
    else if (action === 'action' || action === 'up') this.confirm();
  }

  override pointer(x: number, y: number): void {
    if (!this.running || this.openTimer > 0) return;
    for (let i = 0; i < 3; i++) {
      const r = this.optionRect(i);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        this.selected = i;
        this.confirm();
        return;
      }
    }
  }

  private confirm(): void {
    const seal = this.seals[this.current];
    if (seal.options[this.selected] === seal.correct) {
      this.current++;
      this.selected = 1;
      this.messageOk = true;
      this.message = this.current >= this.seals.length ? '¡Último sello abierto!' : '¡Sello abierto!';
      this.messageTimer = 90;
      if (this.current >= this.seals.length) this.openTimer = 1;
    } else {
      this.mistakes++;
      this.shake = 18;
      this.messageOk = false;
      this.message = 'Ese no es. ' + seal.hint;
      this.messageTimer = 230;
    }
  }

  update(): void {
    if (this.messageTimer > 0) this.messageTimer--;
    if (this.shake > 0) this.shake--;
    if (this.openTimer > 0) {
      this.openTimer++;
      if (this.openTimer > 80 && this.phase === 'playing') {
        this.phase = 'won';
        this.releaseKeys();
      }
    }
  }

  render(ctx: CanvasRenderingContext2D, tick: number): void {
    drawBackdrop(ctx, '#1c1209', '#2b1d10');
    drawStonePlatform(ctx, 0, 206, CANVAS_W, CANVAS_H - 206, '#f59e0b');

    this.drawChest(ctx, tick);
    this.drawScroll(ctx);
  }

  private drawChest(ctx: CanvasRenderingContext2D, tick: number): void {
    const open = this.openTimer > 0;
    const dx = this.shake > 0 ? Math.sin(this.shake * 2) * 4 : 0;
    const x = 28 + dx;
    const y = 118;
    const lid = open ? Math.min(1, this.openTimer / 30) : 0;

    ctx.save();
    // cuerpo
    ctx.fillStyle = '#92400e';
    ctx.fillRect(x, y + 28, 150, 60);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y + 28, 150, 60);
    // tapa
    ctx.translate(x, y + 28);
    ctx.rotate(-lid * 0.9);
    ctx.fillStyle = open ? '#fde047' : '#b45309';
    ctx.fillRect(0, -26, 150, 26);
    ctx.strokeRect(0, -26, 150, 26);
    ctx.restore();

    if (open) {
      ctx.save();
      ctx.shadowColor = '#fde047';
      ctx.shadowBlur = 30;
      ctx.fillStyle = 'rgba(253, 224, 71, 0.55)';
      ctx.beginPath();
      ctx.ellipse(x + 75, y + 30, 55, 14 + Math.sin(tick * 0.2) * 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // candados
    for (let i = 0; i < this.seals.length; i++) {
      const lx = x + 20 + i * 34;
      const ly = y + 52;
      const opened = i < this.current;
      ctx.strokeStyle = opened ? '#86efac' : '#e2e8f0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(lx + 10, ly + (opened ? -2 : 2), 7, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = opened ? '#22c55e' : this.unlocked ? '#fbbf24' : '#64748b';
      ctx.fillRect(lx, ly + 2, 20, 16);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(lx + 8, ly + 7, 4, 6);
    }

    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde68a';
    ctx.fillText(`Sellos abiertos: ${Math.min(this.current, this.seals.length)}/${this.seals.length}`, x + 75, y + 102);
  }

  private drawScroll(ctx: CanvasRenderingContext2D): void {
    const x = 210;
    const y = 12;
    const w = 340;
    const h = 192;

    ctx.fillStyle = '#f5e6c8';
    roundRectPath(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#7c2d12';
    ctx.font = `bold 12px ${FONT}`;
    ctx.fillText('INSTRUCCIONES DE SELLADO', x + 14, y + 18);

    if (!this.unlocked) {
      ctx.fillStyle = '#92400e';
      ctx.font = `13px ${FONT}`;
      const lines = wrapText(ctx, 'El pergamino está en blanco porque la función del cofre aún no devuelve su volumen. Completa el código para leer las instrucciones.', w - 30);
      lines.forEach((ln, i) => ctx.fillText(ln, x + 14, y + 52 + i * 18));
      return;
    }

    if (this.current >= this.seals.length) {
      ctx.fillStyle = '#166534';
      ctx.font = `bold 15px ${FONT}`;
      ctx.fillText('¡Los 4 sellos están abiertos!', x + 14, y + 70);
      ctx.fillStyle = '#7c2d12';
      ctx.font = `13px ${FONT}`;
      ctx.fillText('El cofre se abre...', x + 14, y + 96);
      return;
    }

    const seal = this.seals[this.current];
    ctx.fillStyle = '#9a3412';
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText(`Sello ${this.current + 1} de ${this.seals.length} · ${seal.title}`, x + 14, y + 40);

    ctx.fillStyle = '#431407';
    ctx.font = `13px ${FONT}`;
    wrapText(ctx, seal.prompt, w - 30).forEach((ln, i) => ctx.fillText(ln, x + 14, y + 64 + i * 17));

    // opciones
    for (let i = 0; i < 3; i++) {
      const r = this.optionRect(i);
      const isSel = i === this.selected;
      ctx.fillStyle = isSel ? '#fbbf24' : '#fde68a';
      roundRectPath(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.fill();
      ctx.strokeStyle = isSel ? '#b45309' : '#d6a85b';
      ctx.lineWidth = isSel ? 3 : 1.5;
      ctx.stroke();
      ctx.fillStyle = '#431407';
      ctx.font = `bold 20px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(String(seal.options[i]), r.x + r.w / 2, r.y + r.h / 2 + 1);
    }

    // mensaje de ayuda o éxito
    if (this.messageTimer > 0) {
      ctx.textAlign = 'left';
      ctx.font = `bold 11px ${FONT}`;
      ctx.fillStyle = this.messageOk ? '#166534' : '#b91c1c';
      wrapText(ctx, this.message, w - 30).forEach((ln, i) => ctx.fillText(ln, x + 14, y + 128 + i * 14));
    } else {
      drawLabel(ctx, '← → elegir · ESPACIO confirmar', x + 14, y + 130, 10, '#fde68a');
    }
  }
}
