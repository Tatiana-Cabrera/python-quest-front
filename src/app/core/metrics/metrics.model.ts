/** Medidas de uso de una misión (alimentan las variables de la Tabla 2 del plan de evaluación). */
export interface MissionMetrics {
  /** Veces que el jugador abrió el reto. */
  visits: number;
  /** Veces que presionó "Lanzar hechizo". */
  runs: number;
  /** Ejecuciones con error (cualquier tipo). */
  failedRuns: number;
  /** Errores de comprensión: escribió solo números en lugar de usar las variables. */
  constantErrors: number;
  /** Veces que pidió ayuda (abrió pistas o el paso a paso). */
  helpRequests: number;
  /** Piezas insertadas con el teclado asistido. */
  assistInserts: number;
  /** Milisegundos desde que abrió el reto hasta que su código fue correcto (primera vez). */
  codeSolvedMs: number | null;
  /** Milisegundos desde que abrió el reto hasta que lo completó (primera vez). */
  completedMs: number | null;
  completed: boolean;
  bestStars: number;
}

export interface SurveyResponse {
  /** 1 (muy difícil) a 5 (muy fácil). */
  ease: number;
  /** 1 (muy confusas) a 5 (muy claras). */
  clarity: number;
  /** 1 (nada divertido) a 5 (muy divertido). */
  fun: number;
  comment: string;
  answeredAt: string;
}

export interface MetricsData {
  version: 1;
  missions: Record<number, MissionMetrics>;
  survey: SurveyResponse | null;
}

export function emptyMissionMetrics(): MissionMetrics {
  return {
    visits: 0,
    runs: 0,
    failedRuns: 0,
    constantErrors: 0,
    helpRequests: 0,
    assistInserts: 0,
    codeSolvedMs: null,
    completedMs: null,
    completed: false,
    bestStars: 0
  };
}

export function emptyMetrics(): MetricsData {
  return { version: 1, missions: {}, survey: null };
}
