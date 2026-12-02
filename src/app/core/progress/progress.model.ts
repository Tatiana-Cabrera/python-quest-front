/** Estado visible de una misión en el mapa. */
export type MissionStatus = 'completed' | 'unlocked' | 'locked';

/** Progreso guardado de una misión completada. */
export interface MissionProgress {
  /** Mejor puntuación obtenida (1 a 3 estrellas). */
  stars: number;
  /** Fecha ISO de la primera vez que se completó. */
  completedAt: string;
}

export interface StreakState {
  count: number;
  /** Último día con actividad, formato AAAA-MM-DD (hora local). */
  lastDate: string | null;
}

/**
 * Lo ÚNICO que se persiste. Todo lo demás (XP, nivel, qué misiones están
 * desbloqueadas, logros) se DERIVA de este objeto en ProgressService.
 * Así el backend futuro solo tiene que guardar y devolver esta estructura.
 */
export interface PlayerProgress {
  version: 1;
  missions: Record<number, MissionProgress>;
  streak: StreakState;
}

export function emptyProgress(): PlayerProgress {
  return { version: 1, missions: {}, streak: { count: 0, lastDate: null } };
}
