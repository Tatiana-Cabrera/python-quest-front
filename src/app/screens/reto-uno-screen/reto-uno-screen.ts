import {
  AfterViewInit,
  Component,
  ElementRef,
  HostListener,
  Inject,
  OnDestroy,
  PLATFORM_ID,
  ViewChild
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

interface Gem {
  x: number;
  y: number;
  collected: boolean;
}

@Component({
  selector: 'app-reto-uno-screen',
  imports: [RouterLink, FormsModule],
  templateUrl: './reto-uno-screen.html',
  styleUrl: './reto-uno-screen.scss'
})
export class RetoUnoScreen implements AfterViewInit, OnDestroy {
  @ViewChild('gameCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('codeInput') codeInputRef!: ElementRef<HTMLTextAreaElement>;

  private ctx: CanvasRenderingContext2D | null = null;
  private animationFrameId: number | null = null;
  private isBrowser: boolean;

  // Estado del reto y del estudiante
  currentXp = 150;
  activeHint = 0;
  compileStatus: 'idle' | 'success' | 'error' = 'idle';
  energyValue = 0;
  gameUnlocked = false;
  gameWon = false;
  isGameExpanded = false;

  consoleOutput = 'Esperando que lances el hechizo...';
  feedbackMessage = '';
  companionTip = 'Declara la variable "area" multiplicando lado * lado y muéstrala con print(area).';

  readonly initialCode = `# Repara el puente cuadrado de lado 10
lado = 10
area = 
print(area)`;

  userCode = this.initialCode;

  codeSnippets = [
    { label: 'lado * lado', value: 'lado * lado' },
    { label: 'lado ** 2', value: 'lado ** 2' },
    { label: 'print(area)', value: 'print(area)' }
  ];

  // Física y entidades del videojuego 2D (560x230)
  private readonly floorY = 178;
  private readonly gapStartX = 140;
  private readonly gapWidth = 260;
  private readonly chestX = 468;

  private keys = { left: false, right: false };
  private player = {
    x: 48,
    y: 142,
    width: 26,
    height: 36,
    vx: 0,
    vy: 0,
    onGround: true,
    facingRight: true
  };

  private gems: Gem[] = [
    { x: 205, y: 140, collected: false },
    { x: 270, y: 118, collected: false },
    { x: 335, y: 140, collected: false }
  ];

  private tick = 0;

  constructor(@Inject(PLATFORM_ID) platformId: Object) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  get lineNumbers(): number[] {
    const count = Math.max(5, this.userCode.split('\n').length);
    return Array.from({ length: count }, (_, i) => i + 1);
  }

  get energyBarPercent(): number {
    return Math.min(100, Math.max(0, this.energyValue));
  }

  get gemsCollected(): number {
    return this.gems.filter((g) => g.collected).length;
  }

  get totalGems(): number {
    return this.gems.length;
  }

  ngAfterViewInit(): void {
    if (!this.isBrowser) return;
    const canvas = this.canvasRef?.nativeElement;
    if (!canvas) return;
    this.ctx = canvas.getContext('2d');
    this.startGameLoop();
  }

  ngOnDestroy(): void {
    if (this.animationFrameId !== null && this.isBrowser) {
      cancelAnimationFrame(this.animationFrameId);
    }
  }

  toggleHint(level: number): void {
    this.activeHint = this.activeHint === level ? 0 : level;
  }

  resetCode(): void {
    this.userCode = this.initialCode;
    this.compileStatus = 'idle';
    this.energyValue = 0;
    this.gameUnlocked = false;
    this.gameWon = false;
    this.consoleOutput = 'Código reiniciado. ¡Intenta de nuevo!';
    this.feedbackMessage = '';
    this.resetPlayerPosition();
  }

  insertSnippet(snippet: string): void {
    const textarea = this.codeInputRef?.nativeElement;
    if (!textarea) {
      this.userCode += snippet;
      return;
    }
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    this.userCode =
      this.userCode.substring(0, start) + snippet + this.userCode.substring(end);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + snippet.length, start + snippet.length);
    });
  }

  // Evaluador seguro de Python para el Reto 1 (Área del Cuadrado)
  runCode(): void {
    const rawLines = this.userCode
      .split('\n')
      .map((l) => l.split('#')[0].trim())
      .filter((l) => l.length > 0);

    const vars: Record<string, number> = {};
    let printedValue: number | null = null;
    let hasPrintCall = false;

    for (const line of rawLines) {
      // Asignación: variable = expresion
      if (line.includes('=') && !line.startsWith('print(')) {
        const [lhs, ...rhsParts] = line.split('=');
        const varName = lhs.trim();
        const rhs = rhsParts.join('=').trim();

        if (!/^[a-zA-Z_]\w*$/.test(varName)) {
          this.setError(
            `Nombre de variable inválido: "${varName}".`,
            'Usa nombres simples sin espacios ni acentos, como "lado" o "area".'
          );
          return;
        }
        if (!rhs) {
          this.setError(
            `SyntaxError: falta el valor después de "${varName} =".`,
            'Completa la fórmula del área del cuadrado: lado * lado.'
          );
          return;
        }

        const evaluated = this.evalSimpleMath(rhs, vars);
        if (evaluated === null || Number.isNaN(evaluated)) {
          this.setError(
            `Error al evaluar "${rhs}".`,
            'Revisa que las variables existan y usa operadores válidos (+, -, *, /, **).'
          );
          return;
        }
        vars[varName] = evaluated;
      } else if (line.startsWith('print(') && line.endsWith(')')) {
        hasPrintCall = true;
        const inner = line.slice(6, -1).trim();
        const evaluated = this.evalSimpleMath(inner, vars);
        if (evaluated === null || Number.isNaN(evaluated)) {
          this.setError(
            `NameError: no se reconoce "${inner}" dentro de print().`,
            'Asegúrate de haber creado la variable "area" antes de imprimirla.'
          );
          return;
        }
        printedValue = evaluated;
      } else {
        this.setError(
          `SyntaxError en la línea: "${line}".`,
          'Revisa los paréntesis de print(area) o el signo "=" en tus variables.'
        );
        return;
      }
    }

    if (vars['area'] === undefined) {
      this.setError(
        'No encontramos la variable "area".',
        'Declara "area = lado * lado" para calcular la energía del puente.'
      );
      return;
    }

    const calculatedArea = vars['area'];
    this.energyValue = Math.max(0, Math.round(calculatedArea));

    if (!hasPrintCall) {
      this.setError(
        `Calculaste area = ${calculatedArea}, pero olvidaste mostrarla.`,
        'Agrega print(area) al final para activar la consola.'
      );
      return;
    }

    if (calculatedArea !== 100 || printedValue !== 100) {
      this.gameUnlocked = false;
      this.compileStatus = 'error';
      this.consoleOutput = String(printedValue);
      this.feedbackMessage = `El puente solo recibió ${calculatedArea}/100 de energía. Recuerda: Área del cuadrado = lado * lado (10 * 10).`;
      this.companionTip = '¡Casi! Revisa la fórmula: multiplicar lado * lado te dará los 100 puntos exactos.';
      return;
    }

    // ¡Éxito! Desbloquea el videojuego 2D
    this.compileStatus = 'success';
    this.consoleOutput = '100';
    this.feedbackMessage = '¡Muy bien! El puente mágico se activó. ¡Ahora camina hacia el cofre!';
    this.companionTip = '¡Puente reparado! Usa las flechas del teclado (o los botones) y Espacio para recoger las gemas y abrir el cofre.';
    if (!this.gameUnlocked) {
      this.gameUnlocked = true;
      this.currentXp = 300;
    }
    this.isGameExpanded = true;
    this.codeInputRef?.nativeElement.blur();
  }

  private evalSimpleMath(expr: string, vars: Record<string, number>): number | null {
    let replaced = expr;
    for (const [key, val] of Object.entries(vars)) {
      const regex = new RegExp(`\\b${key}\\b`, 'g');
      replaced = replaced.replace(regex, String(val));
    }
    // Solo permite dígitos, espacios, puntos, paréntesis y operadores aritméticos seguros
    if (!/^[0-9+\-*/().\s]+$/.test(replaced)) {
      return null;
    }
    try {
      const result = Function(`"use strict"; return (${replaced});`)();
      return typeof result === 'number' && Number.isFinite(result) ? result : null;
    } catch {
      return null;
    }
  }

  private setError(consoleMsg: string, tip: string): void {
    this.compileStatus = 'error';
    this.gameUnlocked = false;
    this.consoleOutput = consoleMsg;
    this.feedbackMessage = tip;
    this.companionTip = tip;
  }

  // --- CONTROLES DEL JUEGO 2D ---
  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if (event.code === 'Escape' && this.isGameExpanded) {
      this.isGameExpanded = false;
      return;
    }
    if (!this.gameUnlocked || this.gameWon) return;
    if (document.activeElement?.tagName === 'TEXTAREA') return;

    if (event.code === 'ArrowRight' || event.code === 'KeyD') {
      event.preventDefault();
      this.keys.right = true;
    } else if (event.code === 'ArrowLeft' || event.code === 'KeyA') {
      event.preventDefault();
      this.keys.left = true;
    } else if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') {
      event.preventDefault();
      this.triggerJump();
    }
  }

  @HostListener('window:keyup', ['$event'])
  onKeyUp(event: KeyboardEvent): void {
    if (event.code === 'ArrowRight' || event.code === 'KeyD') {
      this.keys.right = false;
    } else if (event.code === 'ArrowLeft' || event.code === 'KeyA') {
      this.keys.left = false;
    }
  }

  setKey(dir: 'left' | 'right', pressed: boolean): void {
    if (!this.gameUnlocked || this.gameWon) return;
    this.keys[dir] = pressed;
  }

  triggerJump(): void {
    if (!this.gameUnlocked || this.gameWon) return;
    if (this.player.onGround) {
      this.player.vy = -8.2;
      this.player.onGround = false;
    }
  }

  resetPlayerPosition(): void {
    this.gameWon = false;
    this.player.x = 48;
    this.player.y = this.floorY - this.player.height;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.onGround = true;
    this.gems.forEach((g) => (g.collected = false));
  }

  // --- BUCLE DEL MOTOR 2D (HTML5 CANVAS) ---
  private startGameLoop(): void {
    const loop = () => {
      this.tick++;
      this.updatePhysics();
      this.renderCanvas();
      this.animationFrameId = requestAnimationFrame(loop);
    };
    this.animationFrameId = requestAnimationFrame(loop);
  }

  private updatePhysics(): void {
    if (!this.gameUnlocked || this.gameWon) return;

    const speed = 3.2;
    if (this.keys.right) {
      this.player.vx = speed;
      this.player.facingRight = true;
    } else if (this.keys.left) {
      this.player.vx = -speed;
      this.player.facingRight = false;
    } else {
      this.player.vx *= 0.72;
    }

    this.player.vy += 0.45; // Gravedad
    this.player.x += this.player.vx;
    this.player.y += this.player.vy;

    // Límites horizontales del canvas
    if (this.player.x < 10) this.player.x = 10;
    if (this.player.x > 520) this.player.x = 520;

    // Colisión con suelo y puente activado
    if (this.player.y + this.player.height >= this.floorY) {
      this.player.y = this.floorY - this.player.height;
      this.player.vy = 0;
      this.player.onGround = true;
    }

    // Recolectar gemas
    for (const gem of this.gems) {
      if (gem.collected) continue;
      const dx = this.player.x + this.player.width / 2 - gem.x;
      const dy = this.player.y + this.player.height / 2 - gem.y;
      if (Math.hypot(dx, dy) < 24) {
        gem.collected = true;
      }
    }

    // Alcanzar el cofre
    if (this.player.x + this.player.width >= this.chestX) {
      this.gameWon = true;
      this.keys.left = false;
      this.keys.right = false;
    }
  }

  private renderCanvas(): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const W = 560;
    const H = 230;

    // 1. Fondo mazmorra nocturna
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#091124');
    bgGrad.addColorStop(1, '#121d36');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Estrellas / partículas de fondo
    ctx.fillStyle = 'rgba(0, 210, 255, 0.28)';
    for (let i = 0; i < 18; i++) {
      const sx = (i * 73) % W;
      const sy = (i * 41) % 130;
      ctx.fillRect(sx, sy, 2, 2);
    }

    // 2. Plataformas de piedra izquierda y derecha
    this.drawStonePlatform(ctx, 0, this.floorY, this.gapStartX, H - this.floorY);
    this.drawStonePlatform(ctx, this.gapStartX + this.gapWidth, this.floorY, W - (this.gapStartX + this.gapWidth), H - this.floorY);

    // 3. Puente de energía (reacciona en vivo al código del estudiante)
    const builtWidth = (this.energyBarPercent / 100) * this.gapWidth;
    if (builtWidth > 0) {
      ctx.save();
      ctx.fillStyle = this.gameUnlocked ? '#00e676' : '#f59e0b';
      ctx.shadowColor = this.gameUnlocked ? '#00e676' : '#f59e0b';
      ctx.shadowBlur = 14;
      ctx.fillRect(this.gapStartX, this.floorY, builtWidth, 12);

      // Cuadrícula interna simbolizando el área 10x10
      ctx.strokeStyle = 'rgba(4, 18, 11, 0.45)';
      ctx.lineWidth = 1;
      for (let x = this.gapStartX; x < this.gapStartX + builtWidth; x += 26) {
        ctx.strokeRect(x, this.floorY, 26, 12);
      }
      ctx.restore();
    } else {
      // Silueta punteada de puente roto
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.55)';
      ctx.setLineDash([6, 6]);
      ctx.strokeRect(this.gapStartX + 2, this.floorY + 1, this.gapWidth - 4, 10);
      ctx.setLineDash([]);
    }

    // 4. Gemas flotantes
    for (const gem of this.gems) {
      if (gem.collected) continue;
      const floatY = gem.y + Math.sin(this.tick * 0.08 + gem.x) * 4;
      ctx.save();
      ctx.fillStyle = '#00e676';
      ctx.shadowColor = '#00e676';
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

    // 5. Cofre del tesoro
    this.drawChest(ctx, this.chestX, this.floorY - 34, this.gameWon);

    // 6. Personaje Mago 2D
    this.drawMage(ctx, this.player.x, this.player.y, this.player.facingRight);
  }

  private drawStonePlatform(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(x, y, w, 6);
    ctx.strokeStyle = '#0f172a';
    ctx.strokeRect(x, y, w, h);
  }

  private drawChest(ctx: CanvasRenderingContext2D, x: number, y: number, opened: boolean): void {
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

  private drawMage(ctx: CanvasRenderingContext2D, x: number, y: number, facingRight: boolean): void {
    // Túnica
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(x + 4, y + 16, 18, 20);
    // Cabeza
    ctx.fillStyle = '#fed7aa';
    ctx.fillRect(x + 6, y + 6, 14, 11);
    // Ojos
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(facingRight ? x + 14 : x + 8, y + 10, 3, 3);
    // Sombrero de mago
    ctx.fillStyle = '#7c3aed';
    ctx.beginPath();
    ctx.moveTo(x + 13, y - 8);
    ctx.lineTo(x + 26, y + 7);
    ctx.lineTo(x, y + 7);
    ctx.closePath();
    ctx.fill();
    // Bastón mágico
    const staffX = facingRight ? x + 25 : x - 2;
    ctx.fillStyle = '#a16207';
    ctx.fillRect(staffX, y + 8, 3, 26);
    ctx.fillStyle = '#00d2ff';
    ctx.beginPath();
    ctx.arc(staffX + 1.5, y + 7, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  toggleFullscreen(): void {
  this.isGameExpanded = !this.isGameExpanded;
  if (this.isGameExpanded) {
    this.codeInputRef?.nativeElement.blur();
  }
}
}