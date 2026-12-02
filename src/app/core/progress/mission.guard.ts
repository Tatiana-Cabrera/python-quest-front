import { PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CanActivateFn, Router } from '@angular/router';
import { ProgressService } from './progress.service';

/**
 * Impide entrar por URL directa (por ejemplo /reto-tres) a una misión bloqueada.
 *
 * En el servidor (SSR) siempre deja pasar: allí no existe el progreso del
 * jugador (vive en el navegador o, a futuro, en el backend). La comprobación
 * real ocurre en el navegador al arrancar la app.
 */
export const missionGuard =
  (missionId: number): CanActivateFn =>
  async () => {
    const isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
    const progress = inject(ProgressService);
    const router = inject(Router);

    if (!isBrowser) return true;

    await progress.whenReady();
    return progress.isAvailable(missionId) ? true : router.createUrlTree(['/menu']);
  };
