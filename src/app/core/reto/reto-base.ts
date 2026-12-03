import {
  AfterViewInit,
  ChangeDetectorRef,
  Directive,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  ViewChild,
  inject
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { MISSIONS, MissionDef, missionById } from '../progress/missions.catalog';
import { CompletionResult, ProgressService } from '../progress/progress.service';
import { MetricsService, RunKind } from '../metrics/metrics.service';
import { CANVAS_H, CANVAS_W, GameAction, GamePhase, RetoGame } from './game/reto-game';
import { MessagePair, RetoConfig } from './reto-config';

export type TokenKind = 'var' | 'op' | 'num' | 'unknown';

export interface ExprToken {
  text: string;
  kind: TokenKind;
}

export interface Toast {
  id: number;
  text: string;
  kind: 'ok' | 'xp';
}

/** Rompe una expresión en piezas: números, palabras, operadores (** incluido) y paréntesis. */
const TOKEN_REGEX = /\*\*|\d+(?:\.\d+)?|[a-zA-Z_]\w*|[+\-*/()]/g;

/**
 * Motor común de los 5 retos: editor con una línea editable, evaluador seguro, pistas,
 * HUD y registro del progreso. El videojuego de cada reto es distinto y se enchufa
 * mediante `cfg.createGame()` (ver core/reto/game).
 *
 * Cada reto (RetoUnoScreen, RetoDosScreen...) declara su `cfg` y conserva su propio HTML y SCSS.
 */
@Directive()
export abstract class RetoBase implements OnInit, AfterViewInit, OnDestroy {
  /** Configuración propia de cada reto. */
  abstract readonly cfg: RetoConfig;

  @ViewChild('gameCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('codeInput') codeInputRef!: ElementRef<HTMLInputElement>;

  private readonly progress = inject(ProgressService);
  private readonly metrics = inject(MetricsService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private ctx: CanvasRenderingContext2D | null = null;
  private animationFrameId: number | null = null;
  private tick = 0;
  private lastPhase: GamePhase = 'playing';

  /** Minijuego de este reto. */
  protected game!: RetoGame;

  // Estado del reto y del estudiante
  activeHint = 1;
  showHelpModal = false;
  compileStatus: 'idle' | 'success' | 'error' = 'idle';
  energyValue = 0;
  gameUnlocked = false;
  gameWon = false;
  gameLost = false;

  consoleOutput = 'Esperando que lances el hechizo...';
  feedbackMessage = '';
  companionTip = '';

  /** Solo la zona editable (lo que va después de "area = ", "return ", etc.). */
  areaExpression = '';

  /** Intentos fallidos del estudiante; sirve para calcular las estrellas. */
  failedAttempts = 0;

  /** Resultado de la última victoria (para el cartel de misión completada). */
  victory: CompletionResult | null = null;

  /** Avisos flotantes ("¡Hechizo correcto!", "+150 XP"). Máximo uno a la vez. */
  toasts: Toast[] = [];
  private toastId = 0;

  /** Se enciende un instante al insertar una pieza (microinteracción del teclado asistido). */
  insertPulse = false;

  private readonly keyMap: Record<string, GameAction> = {
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    ArrowUp: 'up',
    KeyW: 'up',
    ArrowDown: 'down',
    KeyS: 'down',
    Space: 'action'
  };

  // ------------------------------------------------------------ getters UI

  get tokenPalette() {
    return this.cfg.tokens;
  }

  /** La expresión escrita, dividida en piezas con su tipo (para colorearla). */
  get exprTokens(): ExprToken[] {
    const names = Object.keys(this.cfg.vars);
    return (this.areaExpression.match(TOKEN_REGEX) ?? []).map((text) => ({
      text,
      kind: /^\d/.test(text)
        ? 'num'
        : /^[a-zA-Z_]/.test(text)
          ? names.includes(text)
            ? 'var'
            : 'unknown'
          : 'op'
    }));
  }

  /**
   * Validación en tiempo real (antes de ejecutar): avisa de errores evidentes con un mensaje amable.
   * Principio de IHC "prevención de errores".
   */
  get liveHint(): string | null {
    const raw = this.areaExpression.trim();
    if (!raw) return null;

    const tokens = this.exprTokens;
    const unknown = tokens.find((t) => t.kind === 'unknown');
    if (unknown) {
      return `No conozco "${unknown.text}". Tus variables son: ${this.variableList()}.`;
    }

    const open = (raw.match(/\(/g) ?? []).length;
    const close = (raw.match(/\)/g) ?? []).length;
    if (open > close) return 'Falta cerrar un paréntesis ")".';
    if (close > open) return 'Hay un paréntesis ")" de más.';

    if (/[+\-*/]\s*$/.test(raw)) return 'La fórmula termina en un operador: falta un valor al final.';

    if (!tokens.some((t) => t.kind === 'var') && /^[0-9+\-*/().\s]+$/.test(raw)) {
      return `Solo escribiste números. Usa tus variables (${this.variableList()}) para que la fórmula sirva con cualquier medida.`;
    }
    return null;
  }

  private variableList(): string {
    const names = Object.keys(this.cfg.vars);
    return names.length > 1 ? `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}` : names.join('');
  }

  get energyBarPercent(): number {
    return Math.min(100, Math.max(0, this.energyValue));
  }

  /** Frase de resultado del minijuego para el cartel de victoria. */
  get gameSummary(): string {
    return this.game ? this.game.summary : '';
  }

  // Encabezado: XP y nivel reales del jugador
  get xpInLevel(): number {
    return this.progress.xpInLevel();
  }

  get maxXp(): number {
    return this.progress.maxXp;
  }

  get xpPercent(): number {
    return (this.progress.xpInLevel() / this.progress.maxXp) * 100;
  }

  get levelLabel(): string {
    return String(this.progress.level()).padStart(2, '0');
  }

  /** Misión siguiente (si existe) para el botón del cartel de victoria. */
  get nextMission(): MissionDef | undefined {
    return missionById(this.cfg.missionId + 1);
  }

  get nextRoute(): string {
    return this.nextMission?.route ?? '/menu';
  }

  get nextLabel(): string {
    return this.nextMission ? 'Siguiente reto →' : 'Volver al mapa →';
  }

  get unlockedMissionTitle(): string | null {
    const id = this.victory?.unlockedMissionId;
    return id ? (MISSIONS.find((m) => m.id === id)?.title ?? null) : null;
  }

  // --------------------------------------------------------------- ciclo

  ngOnInit(): void {
    this.companionTip = this.cfg.tips.initial;
    this.game = this.cfg.createGame();
    this.metrics.startVisit(this.cfg.missionId);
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

  // ------------------------------------------------------- editor y ayuda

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
    this.metrics.recordHelp(this.cfg.missionId);
    if (this.activeHint === 0) {
      this.activeHint = 1;
    }
  }

  /** El paso a paso es un <details> plegable: abrirlo cuenta como pedir ayuda. */
  onStepsToggle(event: Event): void {
    if ((event.target as HTMLDetailsElement).open) {
      this.metrics.recordHelp(this.cfg.missionId);
    }
  }

  closeHelpModal(): void {
    this.showHelpModal = false;
  }

  toggleHint(level: number): void {
    this.activeHint = this.activeHint === level ? 0 : level;
    if (this.activeHint === level) this.metrics.recordHelp(this.cfg.missionId);
  }

  resetCode(): void {
    this.areaExpression = '';
    this.compileStatus = 'idle';
    this.energyValue = 0;
    this.gameUnlocked = false;
    this.consoleOutput = 'Código reiniciado. ¡Intenta de nuevo!';
    this.feedbackMessage = '';
    this.companionTip = this.cfg.tips.reset;
    this.restartGame();
    this.focusCodeInput();
  }

  /** Agrega una pieza (variable, operador o número) al final de la fórmula. */
  insertToken(token: string): void {
    this.areaExpression = (this.areaExpression.trim() + ' ' + token).trim();
    this.metrics.recordAssist(this.cfg.missionId);
    this.pulseInsert();
    this.focusCodeInput();
  }

  /** Borra la última pieza de la fórmula. */
  deleteLastToken(): void {
    const pieces = this.areaExpression.match(TOKEN_REGEX) ?? [];
    this.areaExpression = pieces.slice(0, -1).join(' ');
    this.focusCodeInput();
  }

  clearExpression(): void {
    this.areaExpression = '';
    this.focusCodeInput();
  }

  private pulseInsert(): void {
    this.insertPulse = true;
    this.cdr.markForCheck();
    if (this.isBrowser) {
      setTimeout(() => {
        this.insertPulse = false;
        this.cdr.markForCheck();
      }, 350);
    }
  }

  private showToast(text: string, kind: Toast['kind']): void {
    this.toasts = [{ id: ++this.toastId, text, kind }];
    this.cdr.markForCheck();
    if (this.isBrowser) {
      const id = this.toastId;
      setTimeout(() => {
        this.toasts = this.toasts.filter((t) => t.id !== id);
        this.cdr.markForCheck();
      }, 1900);
    }
  }

  // ------------------------------------------------------------ evaluador

  /** Evaluador seguro con retroalimentación pedagógica por bloque. */
  runCode(): void {
    const { messages, knownWrong, target } = this.cfg;
    const raw = this.areaExpression.trim();
    const normalized = raw.replace(/\s+/g, '');

    if (!raw) {
      this.energyValue = 0;
      this.setError(messages.empty);
      this.focusCodeInput();
      return;
    }

    // 1. Solo números (sin variables): error de comprensión frecuente en las pruebas con usuarios
    if (/^[0-9+\-*/().\s]+$/.test(raw) && !Object.keys(this.cfg.vars).some((k) => new RegExp('\\b' + k + '\\b').test(raw))) {
      this.energyValue = 0;
      this.setError(
        {
          consoleMsg: `Escribiste solo números (${raw}).`,
          tip: `Un número fijo solo sirve para este caso. Usa tus variables (${this.variableList()}) para que la fórmula funcione con cualquier medida.`
        },
        'constant'
      );
      return;
    }

    // 2. Errores frecuentes conocidos: se explica qué hace cada bloque
    const known = knownWrong.find((w) => w.forms.includes(normalized));
    if (known) {
      this.energyValue = known.energy;
      this.setError(known);
      return;
    }

    // 3. Evaluar con los valores del reto
    const evaluated = this.evalSimpleMath(raw, this.cfg.vars);
    if (evaluated === null) {
      this.energyValue = 0;
      this.setError(messages.invalid(raw));
      return;
    }

    if (this.isClose(evaluated, target)) {
      // Acierta con estos números; ¿también con otros? (evita escribir el resultado a mano)
      if (this.generalizes(raw)) {
        this.handleSuccess(normalized, evaluated);
      } else {
        this.energyValue = 0;
        this.setError(messages.notGeneral);
      }
      return;
    }

    // 4. Resultado distinto: la energía refleja qué tan cerca estuvo (nunca llena la barra)
    this.energyValue = Math.max(0, Math.min(99, Math.round((evaluated / target) * 100)));
    this.setError(messages.wrongResult(this.formatNumber(evaluated), this.formatNumber(target)));
  }

  private handleSuccess(normalized: string, evaluated: number): void {
    const wasLocked = !this.gameUnlocked;
    this.energyValue = 100;
    this.compileStatus = 'success';
    this.consoleOutput = this.formatNumber(evaluated);
    this.feedbackMessage = this.cfg.messages.success(normalized);
    this.companionTip = this.cfg.tips.unlocked;
    this.gameUnlocked = true;
    if (wasLocked) this.restartGame();
    this.metrics.recordRun(this.cfg.missionId, 'ok');
    this.showToast('✨ ¡Hechizo correcto!', 'ok');

    // Que ningún botón con foco robe la tecla Espacio al juego
    if (this.isBrowser && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }

  /**
   * La expresión debe dar el mismo resultado que la fórmula correcta también
   * con otros valores de las variables. Así no se acepta "100" ni "lado * 10".
   */
  private generalizes(raw: string): boolean {
    const { vars, fixedVars, reference, tolerance } = this.cfg;
    const variants: ((n: number) => number)[] = [(n) => n + 2, (n) => n * 2 + 1];

    return variants.every((vary) => {
      const alt: Record<string, number> = {};
      for (const [key, value] of Object.entries(vars)) {
        alt[key] = fixedVars.includes(key) ? value : vary(value);
      }
      const got = this.evalSimpleMath(raw, alt);
      const expected = reference(alt);
      return got !== null && Math.abs(got - expected) <= Math.max(tolerance, Math.abs(expected) * 1e-6);
    });
  }

  private isClose(a: number, b: number): boolean {
    return Math.abs(a - b) <= this.cfg.tolerance;
  }

  private formatNumber(n: number): string {
    return String(parseFloat(n.toFixed(4)));
  }

  private evalSimpleMath(expr: string, vars: Record<string, number>): number | null {
    let replaced = expr;
    for (const [key, val] of Object.entries(vars)) {
      // En un template literal "\b" es el carácter de retroceso, no el límite de palabra:
      // se construye con "\\b" para que RegExp reciba el metacarácter \b.
      const regex = new RegExp('\\b' + key + '\\b', 'g');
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

  private setError(pair: MessagePair, kind: RunKind = 'error'): void {
    this.metrics.recordRun(this.cfg.missionId, kind);
    this.compileStatus = 'error';
    this.gameUnlocked = false;
    this.consoleOutput = pair.consoleMsg;
    this.feedbackMessage = pair.tip;
    this.companionTip = pair.tip;
    this.failedAttempts++;
    // Si había una partida terminada, se limpia el cartel: el juego vuelve a estar bloqueado
    if (this.gameWon || this.gameLost) this.restartGame();
  }

  // ------------------------------------------------------ controles del juego

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if (event.code === 'Escape' && this.showHelpModal) {
      this.closeHelpModal();
      return;
    }
    if (!this.gameUnlocked || this.gameWon || this.gameLost || this.showHelpModal) return;
    const activeTag = document.activeElement?.tagName;
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

    const action = this.keyMap[event.code];
    if (!action) return;
    event.preventDefault();
    this.game.press(action, true);
  }

  @HostListener('window:keyup', ['$event'])
  onKeyUp(event: KeyboardEvent): void {
    const action = this.keyMap[event.code];
    if (!action) return;
    if (this.gameUnlocked) event.preventDefault();
    this.game.press(action, false);
  }

  /** Botones táctiles bajo el juego. */
  press(action: GameAction, pressed: boolean): void {
    if (pressed && (!this.gameUnlocked || this.gameWon || this.gameLost)) return;
    this.game.press(action, pressed);
  }

  /** Clic o toque sobre el lienzo (algunos juegos lo usan, como los sellos del cofre). */
  onCanvasPointer(event: PointerEvent): void {
    if (!this.gameUnlocked || this.gameWon || this.gameLost) return;
    const canvas = this.canvasRef?.nativeElement;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    this.game.pointer(((event.clientX - rect.left) / rect.width) * CANVAS_W, ((event.clientY - rect.top) / rect.height) * CANVAS_H);
  }

  /** Reinicia solo la partida (no el código del estudiante). */
  restartGame(): void {
    this.game.reset();
    this.lastPhase = 'playing';
    this.gameWon = false;
    this.gameLost = false;
    this.victory = null;
    this.cdr.markForCheck();
  }

  // -------------------------------------------------- bucle del motor 2D

  private startGameLoop(): void {
    const loop = () => {
      this.tick++;
      this.game.sync(this.energyBarPercent, this.gameUnlocked);
      this.game.update();
      if (this.ctx) this.game.render(this.ctx, this.tick);
      this.checkPhase();
      this.animationFrameId = requestAnimationFrame(loop);
    };
    this.animationFrameId = requestAnimationFrame(loop);
  }

  private checkPhase(): void {
    const phase = this.game.phase;
    if (phase === this.lastPhase) return;
    this.lastPhase = phase;
    this.gameWon = phase === 'won';
    this.gameLost = phase === 'lost';
    if (this.gameWon) this.handleVictory();
    // Sin zone.js el cambio ocurre dentro de requestAnimationFrame: hay que avisar a Angular.
    this.cdr.markForCheck();
  }

  /**
   * Se cumple el desafío del juego = nivel completado. Se registra el progreso (esto
   * desbloquea la siguiente misión) y se calculan las estrellas:
   *  ★ misión completada · ★ desafío extra del juego · ★ máximo 1 intento fallido
   */
  private handleVictory(): void {
    const stars = 1 + (this.game.bonusEarned ? 1 : 0) + (this.failedAttempts <= 1 ? 1 : 0);

    this.victory = this.progress.completeMission(this.cfg.missionId, stars) ?? {
      xpGained: 0,
      stars,
      bestStars: stars,
      firstCompletion: false,
      unlockedMissionId: null
    };

    this.metrics.recordCompletion(this.cfg.missionId, stars);
    if (this.victory.xpGained > 0) this.showToast(`+${this.victory.xpGained} XP`, 'xp');
  }
}
