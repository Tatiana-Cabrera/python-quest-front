import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { AuthService } from '../auth/auth.service';
import { MetricsData, emptyMetrics } from './metrics.model';
import { MetricsRepository } from './metrics.repository';

/** Métricas guardadas en el navegador, una clave por jugador. */
@Injectable()
export class UserMetricsRepository extends MetricsRepository {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly auth = inject(AuthService);

  private key(): string | null {
    const name = this.auth.username;
    return name ? 'pq.metrics.v1.' + name.toLowerCase() : null;
  }

  async load(): Promise<MetricsData> {
    const key = this.key();
    if (!this.isBrowser || !key) return emptyMetrics();
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as MetricsData) : emptyMetrics();
    } catch {
      return emptyMetrics();
    }
  }

  async save(data: MetricsData): Promise<void> {
    const key = this.key();
    if (!this.isBrowser || !key) return;
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch {
      /* almacenamiento lleno o bloqueado: se ignora, las métricas no son críticas */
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
