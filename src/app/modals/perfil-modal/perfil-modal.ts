import { Component, HostListener, input, output } from '@angular/core';
import { DecimalPipe } from '@angular/common';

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
  player = input<PlayerProfile>({
    username: 'Aventurero',
    avatar: '🤖',
    rank: 'Aprendiz de Geometría',
    level: 1,
    xp: 150,
    maxXp: 500,
    streak: 1,
    missionsDone: 1,
    totalMissions: 5,
    stars: 2
  });

  closed = output<void>();

  achievements: AchievementItem[] = [
    { id: 'vars', title: 'Variables', subtitle: 'Primera misión', icon: '🏆', status: 'unlocked' },
    { id: 'loops', title: 'Bucles', subtitle: 'En progreso...', icon: '🔄', status: 'in-progress' },
    { id: 'funcs', title: 'Funciones', subtitle: 'Bloqueado', icon: '🧩', status: 'locked' }
  ];

  get xpPercent(): number {
    const p = this.player();
    return Math.round((p.xp / p.maxXp) * 100);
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