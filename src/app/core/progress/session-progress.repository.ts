import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { PlayerProgress, emptyProgress } from './progress.model';
import { ProgressRepository } from './progress.repository';

const SESSION_KEY = 'pq.progress.session.v1';
/** Clave de la versión anterior (localStorage): se borra para que no reaparezcan misiones viejas. */
const LEGACY_KEY = 'pq.progress.v1';

/**
 * Guardado por SESIÓN de la pestaña (sessionStorage):
 *  - Cada visita nueva (pestaña nueva o navegador reabierto) empieza desde cero:
 *    ninguna misión completada y solo la Misión 1 disponible.
 *  - Recargar la página (F5) NO pierde el avance de esa visita.
 *
 * Es la opción por defecto mientras no exista el backend. Cuando haya cuentas de usuario,
 * se reemplaza por HttpProgressRepository y el avance vivirá en el servidor.
 * (Si algún día se quiere conservar el avance entre visitas sin backend, existe
 * LocalProgressRepository.)
 */
@Injectable()
export class SessionProgressRepository extends ProgressRepository {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  async load(): Promise<PlayerProgress> {
    if (!this.isBrowser) return emptyProgress();
    try {
      localStorage.removeItem(LEGACY_KEY);
      const raw = sessionStorage.getItem(SESSION_KEY);
      return raw ? (JSON.parse(raw) as PlayerProgress) : emptyProgress();
    } catch {
      return emptyProgress();
    }
  }

  async save(progress: PlayerProgress): Promise<void> {
    if (!this.isBrowser) return;
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(progress));
    } catch {
      /* almacenamiento bloqueado (modo privado): el avance sigue en memoria mientras la página esté abierta */
    }
  }

  async clear(): Promise<void> {
    if (!this.isBrowser) return;
    try {
      sessionStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(LEGACY_KEY);
    } catch {
      /* nada que limpiar */
    }
  }
}
