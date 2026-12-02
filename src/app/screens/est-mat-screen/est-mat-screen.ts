import { Component } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

export interface MathConcept {
  id: string;
  name: string;
  dimension: '2D' | '3D';
  icon: string;
  mathFormula: string;
  unit: string;
  explanation: string;
  paramALabel: string;
  paramBLabel?: string;
  paramCLabel?: string;
}

@Component({
  selector: 'app-est-mat-screen',
  imports: [RouterLink, FormsModule, DecimalPipe],
  templateUrl: './est-mat-screen.html',
  styleUrl: './est-mat-screen.scss'
})
export class EstMatScreen {
  activeFilter: 'all' | '2D' | '3D' = 'all';

  paramA = 8;
  paramB = 6;
  paramC = 7;

  figures: MathConcept[] = [
    {
      id: 'cuadrado',
      name: 'Área del Cuadrado',
      dimension: '2D',
      icon: '🟩',
      mathFormula: 'A = lado × lado',
      unit: 'u²',
      explanation: 'El área mide el espacio interior de una superficie plana multiplicando su lado por sí mismo.',
      paramALabel: 'Lado (lado)'
    },
    {
      id: 'triangulo',
      name: 'Área del Triángulo',
      dimension: '2D',
      icon: '🔺',
      mathFormula: 'A = (base × altura) / 2',
      unit: 'u²',
      explanation: 'Un triángulo ocupa exactamente la mitad del área de un rectángulo con la misma base y altura.',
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
      explanation: 'Utiliza la constante Pi (3.1416) multiplicada por el radio elevado al cuadrado (r²).',
      paramALabel: 'Radio (radio)'
    },
    {
      id: 'prisma',
      name: 'Volumen del Prisma Rectangular',
      dimension: '3D',
      icon: '📦',
      mathFormula: 'V = largo × ancho × alto',
      unit: 'u³',
      explanation: 'El volumen mide cuánto espacio tridimensional cabe dentro de una caja o prisma multiplicando largo, ancho y alto.',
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
      explanation: 'Calcula el espacio interno de un cuerpo redondo en 3D elevando el radio al cubo (r³).',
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

  // --- Dimensiones dinámicas para las figuras SVG (viewBox 280x200) ---
  get squareSize(): number {
    return 24 + (this.paramA / 20) * 116;
  }

  get squareX(): number {
    return 140 - this.squareSize / 2;
  }

  get squareY(): number {
    return 100 - this.squareSize / 2;
  }

  get trianglePoints(): string {
    const basePx = 30 + (this.paramA / 20) * 170;
    const heightPx = 24 + (this.paramB / 20) * 126;
    const baseY = 100 + heightPx / 2;
    const topY = 100 - heightPx / 2;
    const leftX = 140 - basePx / 2;
    const rightX = 140 + basePx / 2;
    return `${leftX},${baseY} ${rightX},${baseY} 140,${topY}`;
  }

  get triangleBaseY(): number {
    const heightPx = 24 + (this.paramB / 20) * 126;
    return 100 + heightPx / 2;
  }

  get triangleTopY(): number {
    const heightPx = 24 + (this.paramB / 20) * 126;
    return 100 - heightPx / 2;
  }

  get circleRadius(): number {
    return 16 + (this.paramA / 20) * 66;
  }

  get sphereRadius(): number {
    return 18 + (this.paramA / 20) * 64;
  }

  get prismFaces(): { front: string; top: string; side: string; labelX: number; labelY: number } {
    const w = 26 + (this.paramA / 20) * 100; // largo
    const d = 12 + (this.paramB / 20) * 46;  // ancho (profundidad)
    const h = 24 + (this.paramC / 20) * 86;  // alto
    const dx = d * 0.72;
    const dy = d * 0.48;

    const x0 = 140 - (w + dx) / 2;
    const y0 = 100 + (h + dy) / 2 - h;

    const front = `${x0},${y0} ${x0 + w},${y0} ${x0 + w},${y0 + h} ${x0},${y0 + h}`;
    const top = `${x0},${y0} ${x0 + dx},${y0 - dy} ${x0 + w + dx},${y0 - dy} ${x0 + w},${y0}`;
    const side = `${x0 + w},${y0} ${x0 + w + dx},${y0 - dy} ${x0 + w + dx},${y0 + h - dy} ${x0 + w},${y0 + h}`;

    return { front, top, side, labelX: x0 + w / 2, labelY: y0 + h + 16 };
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
        return `lado = ${this.paramA}
area = lado * lado
print(area)`;
      case 'triangulo':
        return `base = ${this.paramA}
altura = ${this.paramB}
area = (base * altura) / 2
print(area)`;
      case 'circulo':
        return `pi = 3.1416
radio = ${this.paramA}
area = pi * (radio ** 2)
print(area)`;
      case 'prisma':
        return `largo = ${this.paramA}
ancho = ${this.paramB}
alto = ${this.paramC}
volumen = largo * ancho * alto
print(volumen)`;
      case 'esfera':
        return `pi = 3.1416
radio = ${this.paramA}
volumen = (4 / 3) * pi * (radio ** 3)
print(volumen)`;
      default:
        return '';
    }
  }

  get pythonSnippetLines(): string[] {
    return this.pythonSnippet.split('\n');
  }
}