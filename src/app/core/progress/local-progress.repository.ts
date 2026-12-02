import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { PlayerProgress, emptyProgress } from './progress.model';
import { ProgressRepository } from './progress.repository';

const STORAGE_KEY = 'pq.progress.v1';

/**
 * Alternativa a SessionProgressRepository: conserva el avance entre visitas en este navegador.
 * NO es la opción por defecto (ver app.config.ts). Persistencia en el navegador. Un visitante nuevo no tiene nada
 * guardado, por eso entra con todo bloqueado excepto la Misión 1.
 * En el servidor (SSR) no existe localStorage, así que devuelve progreso vacío.
 */
@Injectable()
export class LocalProgressRepository extends ProgressRepository {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  async load(): Promise<PlayerProgress> {
    if (!this.isBrowser) return emptyProgress();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as PlayerProgress) : emptyProgress();
    } catch {
      return emptyProgress();
    }
  }

  async save(progress: PlayerProgress): Promise<void> {
    if (!this.isBrowser) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  }

  async clear(): Promise<void> {
    if (!this.isBrowser) return;
    localStorage.removeItem(STORAGE_KEY);
  }
}
