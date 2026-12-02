export const CANVAS_W = 560;
export const CANVAS_H = 230;

/** Acciones abstractas del jugador: el teclado y los botones táctiles las traducen igual. */
export type GameAction = 'left' | 'right' | 'up' | 'down' | 'action';

export type GamePhase = 'playing' | 'won' | 'lost';

/**
 * Contrato de un minijuego. Cada reto tiene el suyo; RetoBase solo conoce esta interfaz
 * (editor, evaluador, progreso y HUD son comunes).
 */
export interface RetoGame {
  /** 'won' o 'lost' le avisa al reto que la partida terminó. */
  readonly phase: GamePhase;
  /** Frase para el cartel de victoria. Empieza con verbo en pasado: "derrotaste 8/8 bugs". */
  readonly summary: string;
  /** ¿Se cumplió el desafío extra (segunda estrella)? */
  readonly bonusEarned: boolean;

  /** Se llama en cada cuadro: energía de la barra (0-100) y si el código ya es correcto. */
  sync(energyPercent: number, unlocked: boolean): void;
  /** Reinicia la partida (no toca el código del estudiante). */
  reset(): void;
  press(action: GameAction, pressed: boolean): void;
  /** Clic o toque sobre el lienzo, en coordenadas del lienzo (560x230). */
  pointer(x: number, y: number): void;
  update(): void;
  render(ctx: CanvasRenderingContext2D, tick: number): void;
}

/** Botón táctil que se muestra bajo el juego. */
export interface GameControl {
  action: GameAction;
  label: string;
  aria: string;
}

/** Base con lo común a todos los juegos. */
export abstract class BaseGame implements RetoGame {
  phase: GamePhase = 'playing';
  protected energy = 0;
  protected unlocked = false;
  protected keys: Record<GameAction, boolean> = { left: false, right: false, up: false, down: false, action: false };

  abstract get summary(): string;
  abstract get bonusEarned(): boolean;
  abstract reset(): void;
  abstract update(): void;
  abstract render(ctx: CanvasRenderingContext2D, tick: number): void;

  sync(energyPercent: number, unlocked: boolean): void {
    this.energy = energyPercent;
    if (this.unlocked && !unlocked) this.releaseKeys();
    this.unlocked = unlocked;
  }

  press(action: GameAction, pressed: boolean): void {
    if (pressed && (!this.unlocked || this.phase !== 'playing')) return;
    const changed = this.keys[action] !== pressed;
    this.keys[action] = pressed;
    if (changed) this.onPress(action, pressed);
  }

  pointer(_x: number, _y: number): void {
    /* por defecto, el juego no usa el puntero */
  }

  protected onPress(_action: GameAction, _pressed: boolean): void {
    /* los juegos reaccionan aquí a pulsaciones puntuales */
  }

  protected releaseKeys(): void {
    this.keys = { left: false, right: false, up: false, down: false, action: false };
  }

  /** El juego solo avanza si el código es correcto y la partida sigue en curso. */
  protected get running(): boolean {
    return this.unlocked && this.phase === 'playing';
  }
}
