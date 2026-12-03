import { RetoGame } from './game/reto-game';

/**
 * Piezas del teclado asistido. El alumno arma la fórmula pieza por pieza (en vez de insertar
 * la fórmula completa), con un color por tipo: variables, operadores y números.
 */
export interface TokenPalette {
  variables: string[];
  operators: string[];
  numbers: string[];
}

export interface MessagePair {
  /** Texto que aparece en la consola. */
  consoleMsg: string;
  /** Consejo formativo (consola de retroalimentación y compañero). */
  tip: string;
}

/** Respuesta incorrecta frecuente, con retroalimentación a la medida. */
export interface KnownWrong extends MessagePair {
  /** Formas aceptadas ya normalizadas (sin espacios). */
  forms: string[];
  /** Energía que se muestra (0-100). */
  energy: number;
}

export interface RetoConfig {
  missionId: number;

  /** Valores de las variables del reto (se usan para evaluar la expresión). */
  vars: Record<string, number>;
  /** Variables que son constantes (como pi) y no se alteran en la prueba de generalidad. */
  fixedVars: string[];
  /** Fórmula correcta. Sirve para comprobar que la expresión del estudiante es general. */
  reference: (v: Record<string, number>) => number;
  /** Resultado esperado con los valores del reto. */
  target: number;
  tolerance: number;

  tokens: TokenPalette;
  knownWrong: KnownWrong[];

  messages: {
    empty: MessagePair;
    /** Da el resultado correcto, pero solo con estos números (no usa la fórmula). */
    notGeneral: MessagePair;
    /** Resultado numérico distinto del esperado. */
    wrongResult: (value: string, target: string) => MessagePair;
    /** La expresión no se pudo interpretar. */
    invalid: (raw: string) => MessagePair;
    /** Retroalimentación al acertar, según la forma escrita. */
    success: (normalized: string) => string;
  };

  tips: {
    initial: string;
    reset: string;
    unlocked: string;
  };

  /** Crea el minijuego de este reto (cada reto tiene el suyo). */
  createGame: () => RetoGame;
}
