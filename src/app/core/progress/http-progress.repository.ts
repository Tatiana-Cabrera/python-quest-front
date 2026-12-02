import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { PlayerProgress } from './progress.model';
import { ProgressRepository } from './progress.repository';

/**
 * ============================  BACKEND FUTURO  ============================
 * Implementación lista para cuando exista la API. NO está activa todavía.
 *
 * Para activarla, en src/app/app.config.ts:
 *   1) agrega  provideHttpClient(withFetch())  a los providers, y
 *   2) cambia  { provide: ProgressRepository, useClass: LocalProgressRepository }
 *      por     { provide: ProgressRepository, useClass: HttpProgressRepository }
 *
 * Contrato REST sugerido (el usuario sale del token de sesión, no de la URL):
 *   GET    /api/progress   -> 200 PlayerProgress
 *   PUT    /api/progress   -> 204   (guarda el objeto completo)
 *   DELETE /api/progress   -> 204   (reinicia el progreso)
 *
 * Recomendado en el servidor: validar que una misión solo se pueda completar
 * si la anterior ya está completada (el front-end ya lo hace, pero el cliente
 * nunca debe ser la única barrera).
 * =========================================================================
 */
@Injectable()
export class HttpProgressRepository extends ProgressRepository {
  private readonly http = inject(HttpClient);
  private readonly url = '/api/progress';

  load(): Promise<PlayerProgress> {
    return firstValueFrom(this.http.get<PlayerProgress>(this.url));
  }

  async save(progress: PlayerProgress): Promise<void> {
    await firstValueFrom(this.http.put<void>(this.url, progress));
  }

  async clear(): Promise<void> {
    await firstValueFrom(this.http.delete<void>(this.url));
  }
}
