import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { provideClientHydration } from '@angular/platform-browser';
import { ProgressRepository } from './core/progress/progress.repository';
import { UserProgressRepository } from './core/progress/user-progress.repository';
import { MetricsRepository } from './core/metrics/metrics.repository';
import { UserMetricsRepository } from './core/metrics/user-metrics.repository';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes), provideClientHydration(),

    // Dónde se guardan el avance y las métricas de cada jugador.
    //  - User*Repository:  en este navegador, una clave por jugador (cuentas locales, ver AuthService).
    //  - Http*Repository:  BACKEND FUTURO (ver core/progress/http-progress.repository.ts).
    // Alternativas sin cuentas: SessionProgressRepository (por visita) y LocalProgressRepository.
    { provide: ProgressRepository, useClass: UserProgressRepository },
    { provide: MetricsRepository, useClass: UserMetricsRepository }
  ]
};
