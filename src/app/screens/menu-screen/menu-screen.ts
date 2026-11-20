import { Component, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { PerfilModal } from '../../modals/perfil-modal/perfil-modal';

export type MissionStatus = 'completed' | 'unlocked' | 'locked';

export interface MissionNode {
  id: number;
  title: string;
  mathTopic: string;
  pythonConcept: string;
  icon: string;
  status: MissionStatus;
  stars: number;
  xpReward: number;
  tip: string;
}

@Component({
  selector: 'app-menu-screen',
  imports: [RouterLink, RouterLinkActive, DecimalPipe, PerfilModal],
  templateUrl: './menu-screen.html',
  styleUrl: './menu-screen.scss'
})
export class MenuScreen {
  private router = inject(Router);

  showProfileModal = false;

  player = {
    username: 'Aventurero',
    level: 1,
    xp: 150,
    maxXp: 500,
    streak: 1
  };

  missions: MissionNode[] = [
    {
      id: 1,
      title: 'Las variables arcanas',
      mathTopic: 'Área del Cuadrado (2D)',
      pythonConcept: 'Variables y print()',
      icon: '🟩',
      status: 'completed',
      stars: 2,
      xpReward: 150,
      tip: '¡Excelente! Ya dominas variables y el área del cuadrado (lado * lado). Puedes repetir el reto para conseguir 3 estrellas.'
    },
    {
      id: 2,
      title: 'El escudo triangular',
      mathTopic: 'Área del Triángulo (2D)',
      pythonConcept: 'Operadores aritméticos',
      icon: '🔺',
      status: 'unlocked',
      stars: 0,
      xpReward: 200,
      tip: 'El escudo del héroe está roto. Usa (base * altura) / 2 en Python para reparar su área de defensa.'
    },
    {
      id: 3,
      title: 'El portal circular',
      mathTopic: 'Área del Círculo (2D)',
      pythonConcept: 'Constantes y potencias (**)',
      icon: '🌀',
      status: 'locked',
      stars: 0,
      xpReward: 250,
      tip: 'Completa "El escudo triangular" para desbloquear este portal geométrico.'
    },
    {
      id: 4,
      title: 'El cofre cúbico',
      mathTopic: 'Volumen de Prismas (3D)',
      pythonConcept: 'Funciones básicas (def)',
      icon: '📦',
      status: 'locked',
      stars: 0,
      xpReward: 300,
      tip: 'Necesitas superar el Nivel 3 para calcular la capacidad 3D de este cofre.'
    },
    {
      id: 5,
      title: 'La esfera de energía',
      mathTopic: 'Volumen de Esfera (3D)',
      pythonConcept: 'Reto integrador Python',
      icon: '🔮',
      status: 'locked',
      stars: 0,
      xpReward: 400,
      tip: 'El desafío final de Geometría Arcana. Desbloquea los niveles previos para entrar.'
    }
  ];

  // Selecciona por defecto la misión actual disponible (Nivel 2)
  selectedMission: MissionNode =
    this.missions.find((m) => m.status === 'unlocked') ?? this.missions[0];

  get completedCount(): number {
    return this.missions.filter((m) => m.status === 'completed').length;
  }

  get progressPercentage(): number {
    return Math.round((this.completedCount / this.missions.length) * 100);
  }

  get xpPercentage(): number {
    return Math.round((this.player.xp / this.player.maxXp) * 100);
  }

  get companionMessage(): string {
    return this.selectedMission.tip;
  }

  selectMission(mission: MissionNode): void {
    this.selectedMission = mission;
  }

  getStatusLabel(status: MissionStatus): string {
    const labels: Record<MissionStatus, string> = {
      completed: 'Completada',
      unlocked: 'Disponible',
      locked: 'Bloqueada'
    };
    return labels[status];
  }

  startMission(mission: MissionNode): void {
    if (mission.status === 'locked') return;
    if (mission.id === 1) {
      this.router.navigate(['/reto-uno']);
    }
  }

  logout(): void {
    this.router.navigate(['/login']);
  }
}