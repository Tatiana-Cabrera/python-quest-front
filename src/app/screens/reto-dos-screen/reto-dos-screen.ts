import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { RetoBase } from '../../core/reto/reto-base';
import { RetoConfig } from '../../core/reto/reto-config';
import { ShieldGame } from '../../core/reto/game/shield-game';

/** Reto 2 · El escudo triangular: área del triángulo y operadores aritméticos. */
export const RETO_DOS_CONFIG: RetoConfig = {
  missionId: 2,

  vars: { base: 12, altura: 8 },
  fixedVars: [],
  reference: (v) => (v['base'] * v['altura']) / 2,
  target: 48,
  tolerance: 0.001,

  snippets: [
    { label: '(base * altura) / 2', value: '(base * altura) / 2' },
    { label: 'base * altura / 2', value: 'base * altura / 2' },
    { label: 'base * altura', value: 'base * altura' },
    { label: 'base + altura', value: 'base + altura' },
    { label: '(base + altura) / 2', value: '(base + altura) / 2' }
  ],

  knownWrong: [
    {
      forms: ['base*altura', 'altura*base', '(base*altura)', '(altura*base)'],
      energy: 99,
      consoleMsg: '96 (Sobrecarga: se esperaban 48 puntos de energía)',
      tip: 'El bloque "base * altura" calcula el área de un RECTÁNGULO (12 × 8 = 96). Un triángulo ocupa exactamente la mitad de ese rectángulo, así que falta dividir entre 2.'
    },
    {
      forms: ['base*altura*2', '(base*altura)*2', '2*base*altura', 'altura*base*2'],
      energy: 99,
      consoleMsg: '192 (Sobrecarga: se esperaban 48 puntos de energía)',
      tip: 'Multiplicaste por 2 en lugar de dividir. El triángulo es la MITAD del rectángulo, no el doble: la operación final debe ser "/ 2".'
    },
    {
      forms: ['base+altura', 'altura+base'],
      energy: 42,
      consoleMsg: '20 (Energía insuficiente: 42 / 100)',
      tip: 'El bloque "base + altura" suma dos medidas (12 + 8 = 20). El área mide superficie, y para eso se MULTIPLICA la base por la altura, y luego se divide entre 2.'
    },
    {
      forms: ['(base+altura)/2', '(altura+base)/2'],
      energy: 21,
      consoleMsg: '10 (Energía insuficiente: 21 / 100)',
      tip: 'El bloque "(base + altura) / 2" calcula el promedio de dos medidas (10). Para el área del triángulo se multiplica base por altura antes de dividir entre 2.'
    }
  ],

  messages: {
    empty: {
      consoleMsg: 'SyntaxError: falta completar la expresión después de "area =".',
      tip: 'El área de un triángulo es la mitad del área de un rectángulo con la misma base y altura: (base * altura) / 2. Con base = 12 y altura = 8, esto genera los 48 puntos de energía del escudo.'
    },
    notGeneral: {
      consoleMsg: 'Resultado correcto, pero solo con base = 12 y altura = 8.',
      tip: 'Tu expresión da 48 con estos números, pero no usa la fórmula con las variables "base" y "altura", así que fallaría con otro triángulo. Prueba con "(base * altura) / 2".'
    },
    wrongResult: (value) => ({
      consoleMsg: `${value} (Resultado obtenido fuera de los bloques esperados)`,
      tip: 'Tu código no coincide con ninguno de los bloques de la misión. Recuerda: el área del triángulo es (base × altura) ÷ 2. En Python: "(base * altura) / 2". Debe dar 48.'
    }),
    invalid: (raw) => ({
      consoleMsg: `Error en la expresión: "${raw}".`,
      tip: 'No pude interpretar esta línea. Usa las variables "base" y "altura" con los operadores * (multiplicar) y / (dividir), por ejemplo: (base * altura) / 2.'
    }),
    success: () =>
      '¡Excelente! Tu fórmula toma la mitad del rectángulo (12 × 8 ÷ 2 = 48) y el escudo triangular queda listo. ¡Defiéndete del enemigo!'
  },

  tips: {
    initial: 'Completa la línea 4 (area = ) con la fórmula del área del triángulo para crear tu escudo.',
    reset: 'Escribe o inserta la fórmula del área del triángulo en la línea 4.',
    unlocked: '¡Escudo listo! Mantén ESPACIO (o el botón) para levantarlo justo cuando llegue una bola de fuego. Si lo usas demasiado seguido, se sobrecalienta.'
  },

  createGame: () => new ShieldGame()
};

@Component({
  selector: 'app-reto-dos-screen',
  imports: [RouterLink, FormsModule],
  templateUrl: './reto-dos-screen.html',
  styleUrl: './reto-dos-screen.scss'
})
export class RetoDosScreen extends RetoBase {
  readonly cfg = RETO_DOS_CONFIG;
}
