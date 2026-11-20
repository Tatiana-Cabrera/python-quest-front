import { Component } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';

export interface MathConcept {
  id: string;
  name: string;
  dimension: '2D' | '3D';
  icon: string;
  mathFormula: string;
  unit: string;
  gameUse: string;
  explanation: string;
  gameContext: string;
  paramALabel: string;
  paramBLabel?: string;
  paramCLabel?: string;
}

@Component({
  selector: 'app-est-mat-screen',
  imports: [RouterLink, RouterLinkActive, FormsModule, DecimalPipe],
  templateUrl: './est-mat-screen.html',
  styleUrl: './est-mat-screen.scss'
})
export class EstMatScreen {
  activeFilter: 'all' | '2D' | '3D' = 'all';

  paramA = 6;
  paramB = 4;
  paramC = 5;

  figures: MathConcept[] = [
    {
      id: 'cuadrado',
      name: 'Área del Cuadrado',
      dimension: '2D',
      icon: '🟩',
      mathFormula: 'A = lado × lado',
      unit: 'u²',
      gameUse: 'Zona de colisión (Hitbox)',
      explanation: 'El área mide el espacio interior de una superficie plana multiplicando su lado por sí mismo.',
      gameContext: 'Define el tamaño del bloque seguro o el área que ocupa un personaje en el tablero.',
      paramALabel: 'Lado (lado)'
    },
    {
      id: 'triangulo',
      name: 'Área del Triángulo',
      dimension: '2D',
      icon: '🔺',
      mathFormula: 'A = (base × altura) / 2',
      unit: 'u²',
      gameUse: 'Escudo y rampas de salto',
      explanation: 'Un triángulo ocupa exactamente la mitad del área de un rectángulo con la misma base y altura.',
      gameContext: 'Calcula la cobertura de un escudo triangular o el alcance de un cono de visión.',
      paramALabel: 'Base (base)',
      paramBLabel: 'Altura (altura)'
    },
    {
      id: 'circulo',
      name: 'Área del Círculo',
      dimension: '2D',
      icon: '🌀',
      mathFormula: 'A = π × radio²',
      unit: 'u²',
      gameUse: 'Portales y ondas de energía',
      explanation: 'Utiliza la constante Pi (3.1416) multiplicada por el radio elevado al cuadrado.',
      gameContext: 'Determina el alcance circular de un hechizo o el tamaño de un portal mágico.',
      paramALabel: 'Radio (radio)'
    },
    {
      id: 'prisma',
      name: 'Volumen del Prisma Rectangular',
      dimension: '3D',
      icon: '📦',
      mathFormula: 'V = largo × ancho × alto',
      unit: 'u³',
      gameUse: 'Capacidad de cofres e inventario',
      explanation: 'El volumen mide cuánto espacio tridimensional cabe dentro de una caja o prisma.',
      gameContext: 'Sirve para calcular cuántas gemas o pociones caben dentro de un cofre 3D.',
      paramALabel: 'Largo (largo)',
      paramBLabel: 'Ancho (ancho)',
      paramCLabel: 'Alto (alto)'
    },
    {
      id: 'esfera',
      name: 'Volumen de la Esfera',
      dimension: '3D',
      icon: '🔮',
      mathFormula: 'V = (4 / 3) × π × radio³',
      unit: 'u³',
      gameUse: 'Orbes de energía y planetas',
      explanation: 'Calcula el espacio interno de un cuerpo redondo en 3D elevando el radio al cubo (** 3).',
      gameContext: 'Define la cantidad total de energía mágica almacenada en un orbe protector.',
      paramALabel: 'Radio (radio)'
    }
  ];

  selectedFigure: MathConcept = this.figures[0];

  get filteredFigures(): MathConcept[] {
    if (this.activeFilter === 'all') return this.figures;
    return this.figures.filter((f) => f.dimension === this.activeFilter);
  }

  setFilter(filter: 'all' | '2D' | '3D'): void {
    this.activeFilter = filter;
    if (!this.filteredFigures.some((f) => f.id === this.selectedFigure.id)) {
      this.selectedFigure = this.filteredFigures[0];
    }
  }

  selectFigure(fig: MathConcept): void {
    this.selectedFigure = fig;
  }

  get calculatedResult(): number {
    const pi = 3.1416;
    switch (this.selectedFigure.id) {
      case 'cuadrado':
        return this.paramA * this.paramA;
      case 'triangulo':
        return (this.paramA * this.paramB) / 2;
      case 'circulo':
        return pi * Math.pow(this.paramA, 2);
      case 'prisma':
        return this.paramA * this.paramB * this.paramC;
      case 'esfera':
        return (4 / 3) * pi * Math.pow(this.paramA, 3);
      default:
        return 0;
    }
  }

  get pythonSnippet(): string {
    switch (this.selectedFigure.id) {
      case 'cuadrado':
        return `lado = ${this.paramA}\narea = lado * lado\nprint(area)`;
      case 'triangulo':
        return `base = ${this.paramA}\naltura = ${this.paramB}\narea = (base * altura) / 2\nprint(area)`;
      case 'circulo':
        return `pi = 3.1416\nradio = ${this.paramA}\narea = pi * (radio ** 2)\nprint(area)`;
      case 'prisma':
        return `largo = ${this.paramA}\nancho = ${this.paramB}\nalto = ${this.paramC}\nvolumen = largo * ancho * alto\nprint(volumen)`;
      case 'esfera':
        return `pi = 3.1416\nradio = ${this.paramA}\nvolumen = (4 / 3) * pi * (radio ** 3)\nprint(volumen)`;
      default:
        return '';
    }
  }

  get pythonSnippetLines(): string[] {
    return this.pythonSnippet.split('\n');
  }
}