import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { AuthService } from '../auth/auth.service';
import { MISSIONS } from '../progress/missions.catalog';
import {
  MetricsData,
  MissionMetrics,
  SurveyResponse,
  emptyMetrics,
  emptyMissionMetrics
} from './metrics.model';
import { MetricsRepository } from './metrics.repository';

export type RunKind = 'ok' | 'error' | 'constant';

/**
 * Registra cómo usa cada jugador la plataforma: intentos, errores, ayudas, tiempos y la encuesta final.
 * Son las medidas que prometía la Tabla 2 del plan (efectividad, eficiencia, errores y satisfacción)
 * y se pueden descargar como CSV desde el perfil.
 */
@Injectable({ providedIn: 'root' })
export class MetricsService {
  private readonly repo = inject(MetricsRepository);
  private readonly auth = inject(AuthService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private readonly state = signal<MetricsData>(emptyMetrics());
  private loadSeq = 0;
  /** Momento en que se abrió cada reto en esta visita (para medir tiempos). */
  private readonly visitStart: Record<number, number> = {};

  readonly survey = () => this.state().survey;

  constructor() {
    this.load();
    this.auth.onUserChange(() => this.reload());
  }

  reload(): void {
    this.state.set(emptyMetrics());
    this.load();
  }

  missionMetrics(id: number): MissionMetrics {
    return this.state().missions[id] ?? emptyMissionMetrics();
  }

  hasSurvey(): boolean {
    return this.state().survey !== null;
  }

  // ------------------------------------------------------------ registro

  startVisit(id: number): void {
    if (!this.isBrowser) return;
    this.visitStart[id] = Date.now();
    this.update(id, (m) => ({ ...m, visits: m.visits + 1 }));
  }

  recordRun(id: number, kind: RunKind): void {
    if (!this.isBrowser) return;
    this.update(id, (m) => ({
      ...m,
      runs: m.runs + 1,
      failedRuns: m.failedRuns + (kind === 'ok' ? 0 : 1),
      constantErrors: m.constantErrors + (kind === 'constant' ? 1 : 0),
      codeSolvedMs: kind === 'ok' && m.codeSolvedMs === null ? this.elapsed(id) : m.codeSolvedMs
    }));
  }

  recordHelp(id: number): void {
    if (!this.isBrowser) return;
    this.update(id, (m) => ({ ...m, helpRequests: m.helpRequests + 1 }));
  }

  recordAssist(id: number): void {
    if (!this.isBrowser) return;
    this.update(id, (m) => ({ ...m, assistInserts: m.assistInserts + 1 }));
  }

  recordCompletion(id: number, stars: number): void {
    if (!this.isBrowser) return;
    this.update(id, (m) => ({
      ...m,
      completed: true,
      completedMs: m.completedMs === null ? this.elapsed(id) : m.completedMs,
      bestStars: Math.max(m.bestStars, stars)
    }));
  }

  saveSurvey(input: { ease: number; clarity: number; fun: number; comment: string }): void {
    const survey: SurveyResponse = {
      ease: this.clampRating(input.ease),
      clarity: this.clampRating(input.clarity),
      fun: this.clampRating(input.fun),
      comment: input.comment.trim().slice(0, 300),
      answeredAt: new Date().toISOString()
    };
    const next: MetricsData = { ...this.state(), survey };
    this.state.set(next);
    this.persist(next);
  }

  /** Borra las métricas del jugador actual. */
  reset(): void {
    this.state.set(emptyMetrics());
    this.repo.clear().catch(() => undefined);
  }

  // -------------------------------------------------------------- exportar

  /** CSV (con comillas para Excel) con una fila por misión y, aparte, la encuesta. */
  toCsv(username: string | null = this.auth.username): string {
    const q = (v: string | number | null): string => {
      if (v === null) return '';
      const text = String(v).replace(/"/g, '""');
      return /[",\n;]/.test(text) ? `"${text}"` : text;
    };
    const seconds = (ms: number | null): string => (ms === null ? '' : (ms / 1000).toFixed(1));

    const rows: string[] = [
      [
        'usuario',
        'mision',
        'titulo',
        'completada',
        'estrellas',
        'visitas',
        'ejecuciones',
        'ejecuciones_con_error',
        'errores_de_comprension',
        'ayudas_solicitadas',
        'piezas_teclado_asistido',
        'segundos_hasta_codigo_correcto',
        'segundos_hasta_completar'
      ].join(',')
    ];
    for (const def of MISSIONS) {
      const m = this.missionMetrics(def.id);
      rows.push(
        [
          q(username),
          def.id,
          q(def.title),
          m.completed ? 'si' : 'no',
          m.bestStars,
          m.visits,
          m.runs,
          m.failedRuns,
          m.constantErrors,
          m.helpRequests,
          m.assistInserts,
          seconds(m.codeSolvedMs),
          seconds(m.completedMs)
        ].join(',')
      );
    }

    rows.push('', 'encuesta_usuario,facilidad_1_a_5,claridad_1_a_5,diversion_1_a_5,comentario,fecha');
    const s = this.state().survey;
    rows.push(s ? [q(username), s.ease, s.clarity, s.fun, q(s.comment), q(s.answeredAt)].join(',') : q(username) + ',,,,,sin respuesta');
    return rows.join('\n');
  }

  // --------------------------------------------------------------- privado

  private elapsed(id: number): number {
    const start = this.visitStart[id];
    return start ? Date.now() - start : 0;
  }

  private clampRating(n: number): number {
    return Math.min(5, Math.max(1, Math.round(n)));
  }

  private update(id: number, fn: (m: MissionMetrics) => MissionMetrics): void {
    const current = this.state();
    const next: MetricsData = {
      ...current,
      missions: { ...current.missions, [id]: fn(current.missions[id] ?? emptyMissionMetrics()) }
    };
    this.state.set(next);
    this.persist(next);
  }

  private persist(data: MetricsData): void {
    this.repo.save(data).catch(() => undefined);
  }

  private load(): void {
    const seq = ++this.loadSeq;
    this.repo
      .load()
      .then((loaded) => {
        if (seq !== this.loadSeq) return;
        const data = this.normalize(loaded);
        // Si ya se registró algo mientras cargaba, se conserva lo cargado y se suma lo nuevo.
        const local = this.state();
        const merged: MetricsData = {
          ...data,
          missions: { ...data.missions, ...local.missions },
          survey: local.survey ?? data.survey
        };
        this.state.set(merged);
      })
      .catch(() => undefined);
  }

  private normalize(raw: unknown): MetricsData {
    const base = emptyMetrics();
    if (!raw || typeof raw !== 'object') return base;
    const data = raw as Partial<MetricsData>;
    const missions: Record<number, MissionMetrics> = {};
    for (const def of MISSIONS) {
      const m = data.missions?.[def.id];
      if (m && typeof m === 'object') missions[def.id] = { ...emptyMissionMetrics(), ...m };
    }
    const s = data.survey;
    const survey =
      s && typeof s.ease === 'number' && typeof s.clarity === 'number' && typeof s.fun === 'number' ? s : null;
    return { version: 1, missions, survey };
  }
}
