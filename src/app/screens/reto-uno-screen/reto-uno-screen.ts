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
  @ViewChild('codeInput') codeInputRef!: ElementRef<HTMLInputElement>;

  private ctx: CanvasRenderingContext2D | null = null;
  private animationFrameId: number | null = null;
  private isBrowser: boolean;

  // Estado del reto y del estudiante
  currentXp = 150;
  activeHint = 1;
  showHelpModal = false;
  compileStatus: 'idle' | 'success' | 'error' = 'idle';
  energyValue = 0;
  gameUnlocked = false;
  gameWon = false;

  consoleOutput = 'Esperando que lances el hechizo...';
  feedbackMessage = '';
  companionTip = 'Completa la línea 3 (area = ) con la fórmula del área del cuadrado para activar el puente.';

  // Solo la zona editable después de "area = "
  areaExpression = '';

  codeSnippets = [
    { label: 'lado * lado', value: 'lado * lado' },
    { label: 'lado ** 2', value: 'lado ** 2' },
    { label: 'lado + lado', value: 'lado + lado' },
    { label: 'lado * 4', value: 'lado * 4' },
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
    if (canvas) {
      this.ctx = canvas.getContext('2d');
      this.startGameLoop();
    }
    this.focusCodeInput();
  }

  ngOnDestroy(): void {
    if (this.animationFrameId !== null && this.isBrowser) {
      cancelAnimationFrame(this.animationFrameId);
    }
  }

  focusCodeInput(): void {
    if (!this.isBrowser) return;
    setTimeout(() => {
      const input = this.codeInputRef?.nativeElement;
      if (input) {
        input.focus();
        const len = input.value.length;
        input.setSelectionRange(len, len);
      }
    }, 0);
  }

  openHelpModal(): void {
    this.showHelpModal = true;
    if (this.activeHint === 0) {
      this.activeHint = 1;
    }
  }

  closeHelpModal(): void {
    this.showHelpModal = false;
  }

  toggleHint(level: number): void {
    this.activeHint = this.activeHint === level ? 0 : level;
  }

  resetCode(): void {
    this.areaExpression = '';
    this.compileStatus = 'idle';
    this.energyValue = 0;
    this.gameUnlocked = false;
    this.gameWon = false;
    this.consoleOutput = 'Código reiniciado. ¡Intenta de nuevo!';
    this.feedbackMessage = '';
    this.companionTip = 'Escribe o inserta la fórmula del área del cuadrado en la línea 3.';
    this.resetPlayerPosition();
    this.focusCodeInput();
  }

  insertSnippet(snippet: string): void {
    // Inserta el bloque directamente en la única zona editable (area = ___)
    this.areaExpression = snippet;
    this.focusCodeInput();
  }

  // Evaluador seguro con retroalimentación pedagógica por bloque
  runCode(): void {
    const raw = this.areaExpression.trim();
    const normalized = raw.replace(/\s+/g, '');

    if (!raw) {
      this.energyValue = 0;
      this.setError(
        'SyntaxError: falta completar la expresión después de "area =".',
        'Lo que buscamos es calcular el área del cuadrado (su superficie interior) multiplicando su lado por sí mismo: "lado * lado" o "lado ** 2". Con lado = 10, esto genera los 100 puntos de energía necesarios.'
      );
      this.focusCodeInput();
      return;
    }

    // 1. Verificar bloques incorrectos conocidos y explicar qué hace cada uno
    if (normalized === 'lado+lado') {
      this.energyValue = 20;
      this.setError(
        '20 (Energía insuficiente: 20 / 100)',
        'El bloque "lado + lado" suma dos lados del cuadrado (10 + 10 = 20), lo cual solo mide dos bordes. Para reparar el puente necesitamos su área (superficie completa), no una suma de lados.'
      );
      return;
    }

    if (normalized === 'lado*4' || normalized === '4*lado') {
      this.energyValue = 40;
      this.setError(
        '40 (Energía insuficiente: 40 / 100)',
        'El bloque "lado * 4" calcula el perímetro del cuadrado (la suma de sus 4 bordes: 10 × 4 = 40). Para activar el puente necesitamos el área (el espacio interior), multiplicando lado por lado.'
      );
      return;
    }

    if (normalized === 'print(area)') {
      this.energyValue = 0;
      this.setError(
        'NameError / Acción incorrecta en la asignación de "area".',
        'El bloque "print(area)" sirve para mostrar un resultado en la consola, no para calcular un valor numérico. Además, print(area) ya está escrito automáticamente en la línea 4.'
      );
      return;
    }

    // 2. Verificar bloques correctos conocidos
    const isCorrectBlock = normalized === 'lado*lado' || normalized === 'lado**2';
    const vars: Record<string, number> = { lado: 10 };
    const evaluated = this.evalSimpleMath(raw, vars);

    if (isCorrectBlock && evaluated === 100) {
      this.energyValue = 100;
      this.compileStatus = 'success';
      this.consoleOutput = '100';
      this.feedbackMessage =
        normalized === 'lado**2'
          ? '¡Excelente! "lado ** 2" eleva el lado al cuadrado (10² = 100) y activa el puente mágico. ¡Ahora camina hacia el cofre!'
          : '¡Excelente! "lado * lado" multiplica el lado por sí mismo (10 × 10 = 100) y activa el puente mágico. ¡Ahora camina hacia el cofre!';
      this.companionTip = '¡Puente reparado! Usa las flechas del teclado (o los botones) y Espacio para recoger las gemas y abrir el cofre.';
      if (!this.gameUnlocked) {
        this.gameUnlocked = true;
        this.currentXp = 300;
      }
      this.codeInputRef?.nativeElement.blur();
      return;
    }

    // 3. El código NO pertenece a ningún bloque existente:
    // explicar qué hace la fórmula/acción que buscamos como respuesta
    if (evaluated !== null && !Number.isNaN(evaluated)) {
      this.energyValue = Math.max(0, Math.min(100, Math.round(evaluated)));
      this.setError(
        `${evaluated} (Resultado obtenido fuera de los bloques esperados)`,
        'Tu código no coincide con ninguno de los bloques de la misión. La acción que buscamos es calcular el área del cuadrado usando la variable "lado": multiplicar el lado por sí mismo ("lado * lado") o elevarlo al cuadrado ("lado ** 2") para obtener los 100 puntos de energía del puente.'
      );
    } else {
      this.energyValue = 0;
      this.setError(
        `Error en la expresión: "${raw}".`,
        'Tu código no pertenece a ninguno de los bloques disponibles. Lo que buscamos en esta línea es expresar la fórmula del área del cuadrado: multiplicar la variable "lado" por sí misma ("lado * lado" o "lado ** 2") para calcular la superficie total de 100 unidades.'
      );
    }
  }

  private evalSimpleMath(expr: string, vars: Record<string, number>): number | null {
    let replaced = expr;
    for (const [key, val] of Object.entries(vars)) {
      const regex = new RegExp(`\b${key}\b`, 'g');
      replaced = replaced.replace(regex, String(val));
    }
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
    if (event.code === 'Escape' && this.showHelpModal) {
      this.closeHelpModal();
      return;
    }
    if (!this.gameUnlocked || this.gameWon || this.showHelpModal) return;
    const activeTag = document.activeElement?.tagName;
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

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

    if (this.player.x < 10) this.player.x = 10;
    if (this.player.x > 520) this.player.x = 520;

    if (this.player.y + this.player.height >= this.floorY) {
      this.player.y = this.floorY - this.player.height;
      this.player.vy = 0;
      this.player.onGround = true;
    }

    for (const gem of this.gems) {
      if (gem.collected) continue;
      const dx = this.player.x + this.player.width / 2 - gem.x;
      const dy = this.player.y + this.player.height / 2 - gem.y;
      if (Math.hypot(dx, dy) < 24) {
        gem.collected = true;
      }
    }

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

    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#091124');
    bgGrad.addColorStop(1, '#121d36');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(0, 210, 255, 0.28)';
    for (let i = 0; i < 18; i++) {
      const sx = (i * 73) % W;
      const sy = (i * 41) % 130;
      ctx.fillRect(sx, sy, 2, 2);
    }

    this.drawStonePlatform(ctx, 0, this.floorY, this.gapStartX, H - this.floorY);
    this.drawStonePlatform(ctx, this.gapStartX + this.gapWidth, this.floorY, W - (this.gapStartX + this.gapWidth), H - this.floorY);

    const builtWidth = (this.energyBarPercent / 100) * this.gapWidth;
    if (builtWidth > 0) {
      ctx.save();
      ctx.fillStyle = this.gameUnlocked ? '#00e676' : '#f59e0b';
      ctx.shadowColor = this.gameUnlocked ? '#00e676' : '#f59e0b';
      ctx.shadowBlur = 14;
      ctx.fillRect(this.gapStartX, this.floorY, builtWidth, 12);

      ctx.strokeStyle = 'rgba(4, 18, 11, 0.45)';
      ctx.lineWidth = 1;
      for (let x = this.gapStartX; x < this.gapStartX + builtWidth; x += 26) {
        ctx.strokeRect(x, this.floorY, 26, 12);
      }
      ctx.restore();
    } else {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.55)';
      ctx.setLineDash([6, 6]);
      ctx.strokeRect(this.gapStartX + 2, this.floorY + 1, this.gapWidth - 4, 10);
      ctx.setLineDash([]);
    }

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

    this.drawChest(ctx, this.chestX, this.floorY - 34, this.gameWon);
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
    const staffX = facingRight ? x + 25 : x - 2;
    ctx.fillStyle = '#a16207';
    ctx.fillRect(staffX, y + 8, 3, 26);
    ctx.fillStyle = '#00d2ff';
    ctx.beginPath();
    ctx.arc(staffX + 1.5, y + 7, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}
