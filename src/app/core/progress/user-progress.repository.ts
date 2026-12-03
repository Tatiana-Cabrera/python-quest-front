import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { AuthService } from '../auth/auth.service';
import { PlayerProgress, emptyProgress } from './progress.model';
import { ProgressRepository } from './progress.repository';

/**
 * Guarda el avance POR JUGADOR en el navegador (una clave por usuario).
 * Cada cuenta conserva sus misiones, estrellas y racha entre sesiones, y dos jugadores que
 * comparten computadora no se mezclan. Sin sesión iniciada no se guarda nada.
 *
 * Cuando exista el backend, HttpProgressRepository ocupa su lugar (ver app.config.ts).
 */
@Injectable()
export class UserProgressRepository extends ProgressRepository {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly auth = inject(AuthService);

  private key(): string | null {
    const name = this.auth.username;
    return name ? 'pq.progress.v2.' + name.toLowerCase() : null;
  }

  async load(): Promise<PlayerProgress> {
    const key = this.key();
    if (!this.isBrowser || !key) return emptyProgress();
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as PlayerProgress) : emptyProgress();
    } catch {
      return emptyProgress();
    }
  }

  async save(progress: PlayerProgress): Promise<void> {
    const key = this.key();
    if (!this.isBrowser || !key) return;
    try {
      localStorage.setItem(key, JSON.stringify(progress));
    } catch {
      /* almacenamiento lleno o bloqueado: el avance sigue en memoria */
    }
  }

  async clear(): Promise<void> {
    const key = this.key();
    if (!this.isBrowser || !key) return;
    try {
      localStorage.removeItem(key);
    } catch {
      /* nada que limpiar */
    }
  }
}
