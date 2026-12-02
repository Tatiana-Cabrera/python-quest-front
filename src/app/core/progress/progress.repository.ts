import { PlayerProgress } from './progress.model';

/**
 * Contrato de persistencia del progreso.
 *
 * Hoy se usa SessionProgressRepository (sessionStorage: cada visita empieza de cero).
 * Cuando exista el backend, basta con registrar HttpProgressRepository en
 * app.config.ts (ver http-progress.repository.ts). Ningún componente ni
 * el ProgressService cambian: solo conocen esta clase abstracta.
 *
 * Los métodos son asíncronos a propósito, porque un backend lo será.
 */
export abstract class ProgressRepository {
  abstract load(): Promise<PlayerProgress>;
  abstract save(progress: PlayerProgress): Promise<void>;
  abstract clear(): Promise<void>;
}
