import { Component, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { PerfilModal } from '../../modals/perfil-modal/perfil-modal';
import { MissionView, ProgressService } from '../../core/progress/progress.service';
import { MissionStatus } from '../../core/progress/progress.model';

export type { MissionStatus } from '../../core/progress/progress.model';

@Component({
  selector: 'app-menu-screen',
  imports: [RouterLink, RouterLinkActive, DecimalPipe, PerfilModal],
  templateUrl: './menu-screen.html',
  styleUrl: './menu-screen.scss'
})
export class MenuScreen {
  private router = inject(Router);
  private progress = inject(ProgressService);

  showProfileModal = false;

  /** Misión elegida por el jugador; si es null se muestra la actual (primera disponible). */
  private selectedId: number | null = null;

  /** Datos del HUD, siempre derivados del progreso real. */
  get player() {
    return {
      username: 'Aventurero',
      level: this.progress.level(),
      xp: this.progress.xpInLevel(),
      maxXp: this.progress.maxXp,
      streak: this.progress.streak()
    };
  }

  get missions(): MissionView[] {
    return this.progress.missions();
  }

  get syncError(): boolean {
    return this.progress.syncError();
  }

  /** Por defecto: la misión actual disponible; si ya están todas completadas, la última. */
  get selectedMission(): MissionView {
    const all = this.missions;
    return (
      all.find((m) => m.id === this.selectedId) ??
      all.find((m) => m.status === 'unlocked') ??
      all[all.length - 1]
    );
  }

  get completedCount(): number {
    return this.progress.completedCount();
  }

  get progressPercentage(): number {
    return Math.round((this.completedCount / this.missions.length) * 100);
  }

  get xpPercentage(): number {
    return Math.round((this.progress.xpInLevel() / this.progress.maxXp) * 100);
  }

  get companionMessage(): string {
    const mission = this.selectedMission;
    if (mission.status === 'locked') {
      const previous = this.missions.find((m) => m.id === mission.id - 1);
      return `Completa "${previous?.title ?? 'la misión anterior'}" para desbloquear este nivel.`;
    }
    if (mission.status === 'completed') {
      return mission.stars >= 3
        ? `¡Dominas ${mission.mathTopic} con 3 estrellas! Puedes repetirlo cuando quieras.`
        : `Ya dominas ${mission.mathTopic}. Repite el reto para conseguir 3 estrellas.`;
    }
    return mission.tip;
  }

  selectMission(mission: MissionView): void {
    this.selectedId = mission.id;
  }

  getStatusLabel(status: MissionStatus): string {
    const labels: Record<MissionStatus, string> = {
      completed: 'Completada',
      unlocked: 'Disponible',
      locked: 'Bloqueada'
    };
    return labels[status];
  }

  startMission(mission: MissionView): void {
    if (mission.status === 'locked') return;
    this.router.navigate([mission.route]);
  }

  logout(): void {
    this.router.navigate(['/login']);
  }
}
