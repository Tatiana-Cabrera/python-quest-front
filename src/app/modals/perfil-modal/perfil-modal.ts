import { Component, HostListener, computed, inject, output } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ProgressService } from '../../core/progress/progress.service';
import { AuthService } from '../../core/auth/auth.service';
import { avatarIcon } from '../../core/auth/auth.model';
import { MetricsService } from '../../core/metrics/metrics.service';

export interface PlayerProfile {
  username: string;
  avatar: string;
  rank: string;
  level: number;
  xp: number;
  maxXp: number;
  streak: number;
  missionsDone: number;
  totalMissions: number;
  stars: number;
}

interface AchievementItem {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  status: 'unlocked' | 'in-progress' | 'locked';
}

@Component({
  selector: 'app-perfil-modal',
  imports: [DecimalPipe],
  templateUrl: './perfil-modal.html',
  styleUrl: './perfil-modal.scss'
})
export class PerfilModal {
  private readonly progress = inject(ProgressService);
  private readonly auth = inject(AuthService);
  private readonly metrics = inject(MetricsService);

  /** Perfil derivado del progreso real del jugador. */
  player = computed<PlayerProfile>(() => ({
    username: this.auth.user()?.username ?? 'Aventurero',
    avatar: avatarIcon(this.auth.user()?.avatarId),
    rank: this.progress.rank(),
    level: this.progress.level(),
    xp: this.progress.xpInLevel(),
    maxXp: this.progress.maxXp,
    streak: this.progress.streak(),
    missionsDone: this.progress.completedCount(),
    totalMissions: this.progress.missions().length,
    stars: this.progress.totalStars()
  }));

  closed = output<void>();

  /** Una insignia por misión: se obtiene al completarla. */
  get achievements(): AchievementItem[] {
    return this.progress.missions().map((m) => ({
      id: 'mission-' + m.id,
      title: m.achievement.title,
      icon: m.achievement.icon,
      subtitle:
        m.status === 'completed' ? m.pythonConcept : m.status === 'unlocked' ? 'En progreso...' : 'Bloqueado',
      status: m.status === 'completed' ? 'unlocked' : m.status === 'unlocked' ? 'in-progress' : 'locked'
    }));
  }

  get xpPercent(): number {
    const p = this.player();
    return Math.round((p.xp / p.maxXp) * 100);
  }

  /** Descarga las métricas de uso del jugador (para analizar las pruebas con usuarios). */
  exportData(): void {
    if (typeof document === 'undefined') return;
    const csv = '\ufeff' + this.metrics.toCsv();
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `python-quest-${(this.auth.username ?? 'jugador').toLowerCase()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  /** Borra el progreso (útil para repetir la prueba desde cero). */
  resetProgress(): void {
    const confirmed = typeof window !== 'undefined' ? window.confirm('¿Reiniciar todo tu progreso? Esta acción no se puede deshacer.') : false;
    if (confirmed) {
      this.progress.reset();
      this.metrics.reset();
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeModal();
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeModal();
    }
  }

  closeModal(): void {
    this.closed.emit();
  }
}
