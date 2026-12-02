import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { provideClientHydration } from '@angular/platform-browser';
import { ProgressRepository } from './core/progress/progress.repository';
import { SessionProgressRepository } from './core/progress/session-progress.repository';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes), provideClientHydration(),

    // Dónde se guarda el progreso del jugador.
    //  - SessionProgressRepository: por sesión de la pestaña (cada visita nueva empieza de cero).
    //  - LocalProgressRepository:   conserva el avance entre visitas en este navegador.
    //  - HttpProgressRepository:    BACKEND FUTURO (ver core/progress/http-progress.repository.ts).
    { provide: ProgressRepository, useClass: SessionProgressRepository }
  ]
};
