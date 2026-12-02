import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { RetoBase } from '../../core/reto/reto-base';
import { RetoConfig } from '../../core/reto/reto-config';
import { SealGame } from '../../core/reto/game/seal-game';

/** Reto 4 · El cofre cúbico: volumen de prismas y funciones básicas (def). */
export const RETO_CUATRO_CONFIG: RetoConfig = {
  missionId: 4,

  vars: { largo: 4, ancho: 3, alto: 5 },
  fixedVars: [],
  reference: (v) => v['largo'] * v['ancho'] * v['alto'],
  target: 60,
  tolerance: 0.001,

  snippets: [
    { label: 'largo * ancho * alto', value: 'largo * ancho * alto' },
    { label: 'largo + ancho + alto', value: 'largo + ancho + alto' },
    { label: 'largo * ancho', value: 'largo * ancho' },
    { label: '(largo + ancho) * alto', value: '(largo + ancho) * alto' },
    { label: 'largo ** 3', value: 'largo ** 3' }
  ],

  knownWrong: [
    {
      forms: ['largo+ancho+alto', 'alto+ancho+largo', 'ancho+largo+alto'],
      energy: 20,
      consoleMsg: '12 (Energía insuficiente: 20 / 100)',
      tip: 'El bloque "largo + ancho + alto" suma las tres medidas (4 + 3 + 5 = 12). El volumen mide cuánto cabe dentro del cofre, y para eso se MULTIPLICAN las tres medidas.'
    },
    {
      forms: ['largo*ancho', 'ancho*largo'],
      energy: 20,
      consoleMsg: '12 (Energía insuficiente: 20 / 100)',
      tip: 'El bloque "largo * ancho" calcula solo el área de la base del cofre (4 × 3 = 12). Para el volumen falta multiplicar por el alto: largo * ancho * alto.'
    },
    {
      forms: ['(largo+ancho)*alto', '(ancho+largo)*alto', 'alto*(largo+ancho)'],
      energy: 58,
      consoleMsg: '35 (Energía insuficiente: 58 / 100)',
      tip: 'Los paréntesis suman largo y ancho antes de multiplicar ((4 + 3) × 5 = 35). El volumen necesita multiplicar las tres medidas, sin sumar: largo * ancho * alto.'
    },
    {
      forms: ['largo**3', 'largo*largo*largo'],
      energy: 99,
      consoleMsg: '64 (Sobrecarga: se esperaban 60 puntos de energía)',
      tip: 'El bloque "largo ** 3" solo sirve para un cubo perfecto, donde las tres medidas son iguales. Este cofre mide 4 × 3 × 5, así que usa las tres variables: largo * ancho * alto.'
    }
  ],

  messages: {
    empty: {
      consoleMsg: 'SyntaxError: falta completar la expresión después de "return".',
      tip: 'El volumen de un prisma rectangular es largo × ancho × alto. La función debe devolver (return) ese producto: "largo * ancho * alto" → 4 × 3 × 5 = 60 puntos de energía.'
    },
    notGeneral: {
      consoleMsg: 'Resultado correcto, pero solo con 4, 3 y 5.',
      tip: 'Tu expresión da 60 con estos números, pero no usa las variables "largo", "ancho" y "alto" de la función, así que fallaría con otro cofre. Prueba con "largo * ancho * alto".'
    },
    wrongResult: (value) => ({
      consoleMsg: `${value} (Resultado obtenido fuera de los bloques esperados)`,
      tip: 'Tu código no coincide con ninguno de los bloques de la misión. Recuerda: volumen del prisma = largo × ancho × alto. En Python: "largo * ancho * alto". Debe dar 60.'
    }),
    invalid: (raw) => ({
      consoleMsg: `Error en la expresión: "${raw}".`,
      tip: 'No pude interpretar esta línea. Usa los parámetros "largo", "ancho" y "alto" con el operador * (multiplicar), por ejemplo: largo * ancho * alto.'
    }),
    success: () =>
      '¡Excelente! Tu función devuelve 4 × 3 × 5 = 60. ¡Ahora lee el pergamino y abre los sellos del cofre!'
  },

  tips: {
    initial: 'Completa la línea 3 (return ) con lo que debe devolver la función: el volumen del prisma.',
    reset: 'Escribe o inserta la fórmula del volumen del prisma después de return.',
    unlocked: '¡Función lista! Lee el pergamino: elige la respuesta con ← → y confirma con ESPACIO (o toca la opción).'
  },

  createGame: () => new SealGame()
};

@Component({
  selector: 'app-reto-cuatro-screen',
  imports: [RouterLink, FormsModule],
  templateUrl: './reto-cuatro-screen.html',
  styleUrl: './reto-cuatro-screen.scss'
})
export class RetoCuatroScreen extends RetoBase {
  readonly cfg = RETO_CUATRO_CONFIG;
}
