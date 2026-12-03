import { Injectable, computed, inject, signal } from '@angular/core';
import {
  MISSIONS,
  MissionDef,
  PLAYER_RANKS,
  XP_PER_LEVEL,
  missionById
} from './missions.catalog';
import {
  MissionProgress,
  MissionStatus,
  PlayerProgress,
  emptyProgress
} from './progress.model';
import { ProgressRepository } from './progress.repository';
import { AuthService } from '../auth/auth.service';

/** Misión del catálogo + su estado actual para el jugador. */
export interface MissionView extends MissionDef {
  status: MissionStatus;
  stars: number;
}

export interface CompletionResult {
  /** XP ganada ahora (0 si la misión ya estaba completada). */
  xpGained: number;
  /** Estrellas de esta partida. */
  stars: number;
  /** Mejor puntuación guardada. */
  bestStars: number;
  firstCompletion: boolean;
  /** Id de la misión que se acaba de desbloquear, si hay una nueva. */
  unlockedMissionId: number | null;
}

@Injectable({ providedIn: 'root' })
export class ProgressService {
  private readonly repo = inject(ProgressRepository);
  private readonly auth = inject(AuthService);
  private readonly state = signal<PlayerProgress>(emptyProgress());
  private loading: Promise<void> = Promise.resolve();
  /** Descarta respuestas de cargas viejas si mientras tanto cambió el jugador. */
  private loadSeq = 0;

  /** true si la última sincronización con el repositorio falló. */
  readonly syncError = signal(false);

  readonly maxXp = XP_PER_LEVEL;

  readonly missions = computed<MissionView[]>(() => {
    const done = this.state().missions;
    return MISSIONS.map((m) => ({
      ...m,
      status: this.computeStatus(m.id, done),
      stars: done[m.id]?.stars ?? 0
    }));
  });

  readonly completedCount = computed(() => this.missions().filter((m) => m.status === 'completed').length);
  readonly totalStars = computed(() => this.missions().reduce((sum, m) => sum + m.stars, 0));

  /** XP total = suma de las recompensas de las misiones completadas. */
  readonly xp = computed(() =>
    this.missions()
      .filter((m) => m.status === 'completed')
      .reduce((sum, m) => sum + m.xpReward, 0)
  );
  readonly level = computed(() => Math.floor(this.xp() / XP_PER_LEVEL) + 1);
  readonly xpInLevel = computed(() => this.xp() % XP_PER_LEVEL);
  readonly rank = computed(() => PLAYER_RANKS[Math.min(this.level(), PLAYER_RANKS.length) - 1]);
  readonly streak = computed(() => this.state().streak.count);

  constructor() {
    this.loading = this.load();
    // Al iniciar o cerrar sesión se cambia de jugador: se vuelve a cargar SU avance.
    this.auth.onUserChange(() => this.reload());
  }

  /** Descarta el avance en pantalla y carga el del jugador actual (o vacío si no hay sesión). */
  reload(): Promise<void> {
    this.state.set(emptyProgress());
    this.loading = this.load();
    return this.loading;
  }

  private load(): Promise<void> {
    const seq = ++this.loadSeq;
    return this.repo
      .load()
      .then((loaded) => {
        if (seq !== this.loadSeq) return;
        // Se FUSIONA (no se sobrescribe): si el jugador ya completó algo mientras el progreso
        // guardado seguía cargando (backend lento), no se pierde nada.
        const hadLocalChanges = Object.keys(this.state().missions).length > 0;
        const merged = this.merge(this.normalize(loaded), this.state());
        this.state.set(merged);
        if (hadLocalChanges) this.persist(merged);
      })
      .catch(() => this.syncError.set(true));
  }

  /** Se resuelve cuando el progreso guardado ya se cargó (lo usa el guard). */
  whenReady(): Promise<void> {
    return this.loading;
  }

  statusOf(id: number): MissionStatus {
    return this.computeStatus(id, this.state().missions);
  }

  isAvailable(id: number): boolean {
    return this.statusOf(id) !== 'locked';
  }

  /**
   * Registra una misión completada. Actualiza la pantalla de inmediato y
   * guarda en segundo plano. Devuelve null si la misión no existe o está bloqueada.
   */
  completeMission(id: number, stars: number): CompletionResult | null {
    if (!missionById(id) || !this.isAvailable(id)) return null;

    const safeStars = Math.min(3, Math.max(1, Math.round(stars)));
    const current = this.state();
    const previous: MissionProgress | undefined = current.missions[id];
    const firstCompletion = !previous;
    const bestStars = Math.max(previous?.stars ?? 0, safeStars);

    const next: PlayerProgress = {
      ...current,
      missions: {
        ...current.missions,
        [id]: { stars: bestStars, completedAt: previous?.completedAt ?? new Date().toISOString() }
      },
      streak: this.nextStreak(current)
    };

    const nextMission = missionById(id + 1);
    this.state.set(next);
    this.persist(next);

    return {
      xpGained: firstCompletion ? (missionById(id)?.xpReward ?? 0) : 0,
      stars: safeStars,
      bestStars,
      firstCompletion,
      unlockedMissionId: firstCompletion && nextMission ? nextMission.id : null
    };
  }

  /** Borra todo el progreso (útil para pruebas con usuarios). */
  reset(): void {
    this.state.set(emptyProgress());
    this.repo
      .clear()
      .then(() => this.syncError.set(false))
      .catch(() => this.syncError.set(true));
  }

  // ---------------------------------------------------------------- privado

  /** La Misión 1 siempre está disponible; las demás exigen la anterior completada. */
  private computeStatus(id: number, done: Record<number, MissionProgress>): MissionStatus {
    if (done[id]) return 'completed';
    if (id === 1 || done[id - 1]) return 'unlocked';
    return 'locked';
  }

  private persist(progress: PlayerProgress): void {
    this.repo
      .save(progress)
      .then(() => this.syncError.set(false))
      .catch(() => this.syncError.set(true));
  }

  private nextStreak(current: PlayerProgress): PlayerProgress['streak'] {
    const today = this.dayKey(new Date());
    const { count, lastDate } = current.streak;
    if (lastDate === today) return current.streak;
    if (lastDate && this.daysBetween(lastDate, today) === 1) return { count: count + 1, lastDate: today };
    return { count: 1, lastDate: today };
  }

  private dayKey(date: Date): string {
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${m}-${d}`;
  }

  private daysBetween(from: string, to: string): number {
    return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
  }

  /** Une dos progresos: gana la mejor puntuación de cada misión y la racha más reciente. */
  private merge(a: PlayerProgress, b: PlayerProgress): PlayerProgress {
    const missions: Record<number, MissionProgress> = { ...a.missions };
    for (const def of MISSIONS) {
      const mine = b.missions[def.id];
      const other = missions[def.id];
      if (!mine) continue;
      missions[def.id] = other
        ? {
            stars: Math.max(other.stars, mine.stars),
            completedAt: other.completedAt < mine.completedAt ? other.completedAt : mine.completedAt
          }
        : mine;
    }

    const sa = a.streak;
    const sb = b.streak;
    const newer =
      (sa.lastDate ?? '') === (sb.lastDate ?? '')
        ? sa.count >= sb.count
          ? sa
          : sb
        : (sa.lastDate ?? '') > (sb.lastDate ?? '')
          ? sa
          : sb;

    return { version: 1, missions, streak: { ...newer } };
  }

  /** Valida lo cargado (localStorage o API) para no confiar en datos corruptos o manipulados. */
  private normalize(raw: unknown): PlayerProgress {
    const base = emptyProgress();
    if (!raw || typeof raw !== 'object') return base;
    const data = raw as Partial<PlayerProgress>;

    const missions: Record<number, MissionProgress> = {};
    for (const def of MISSIONS) {
      const item = data.missions?.[def.id];
      if (item && typeof item.stars === 'number') {
        missions[def.id] = {
          stars: Math.min(3, Math.max(1, Math.round(item.stars))),
          completedAt: typeof item.completedAt === 'string' ? item.completedAt : new Date().toISOString()
        };
      }
    }

    // Una misión solo cuenta como completada si todas las anteriores lo están.
    for (const def of MISSIONS) {
      if (def.id > 1 && missions[def.id] && !missions[def.id - 1]) delete missions[def.id];
    }

    const streak = data.streak;
    return {
      version: 1,
      missions,
      streak: {
        count: typeof streak?.count === 'number' && streak.count >= 0 ? Math.floor(streak.count) : 0,
        lastDate: typeof streak?.lastDate === 'string' ? streak.lastDate : null
      }
    };
  }
}
