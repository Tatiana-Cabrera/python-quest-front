import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { RetoBase } from '../../core/reto/reto-base';
import { RetoConfig } from '../../core/reto/reto-config';
import { PortalGame } from '../../core/reto/game/portal-game';

/** Reto 3 · El portal circular: área del círculo, constantes y potencias (**). */
export const RETO_TRES_CONFIG: RetoConfig = {
  missionId: 3,

  vars: { pi: 3.1416, radio: 5 },
  fixedVars: ['pi'],
  reference: (v) => v['pi'] * v['radio'] ** 2,
  target: 78.54,
  tolerance: 0.01,

  snippets: [
    { label: 'pi * radio ** 2', value: 'pi * radio ** 2' },
    { label: 'pi * radio * radio', value: 'pi * radio * radio' },
    { label: '2 * pi * radio', value: '2 * pi * radio' },
    { label: 'pi * radio', value: 'pi * radio' },
    { label: 'radio ** 2', value: 'radio ** 2' }
  ],

  knownWrong: [
    {
      forms: ['2*pi*radio', 'pi*2*radio', 'pi*radio*2', '2*radio*pi', 'radio*2*pi', 'pi*(2*radio)', 'pi*(radio*2)'],
      energy: 40,
      consoleMsg: '31.416 (Energía insuficiente: 40 / 100)',
      tip: 'El bloque "2 * pi * radio" calcula la CIRCUNFERENCIA (el borde del círculo: 2 × 3.1416 × 5 = 31.416). Para activar el portal necesitamos el área (el espacio interior): pi por el radio al cuadrado.'
    },
    {
      forms: ['pi*radio', 'radio*pi'],
      energy: 20,
      consoleMsg: '15.708 (Energía insuficiente: 20 / 100)',
      tip: 'El bloque "pi * radio" se queda corto: falta multiplicar por el radio una vez más. El área del círculo usa el radio al cuadrado: pi * radio * radio, o pi * radio ** 2.'
    },
    {
      forms: ['radio**2', 'radio*radio'],
      energy: 32,
      consoleMsg: '25 (Energía insuficiente: 32 / 100)',
      tip: 'El bloque "radio ** 2" calcula el radio al cuadrado (5² = 25), pero falta multiplicarlo por pi, la constante que convierte ese cuadrado en un círculo.'
    },
    {
      forms: ['(pi*radio)**2'],
      energy: 99,
      consoleMsg: '246.7413 (Sobrecarga: se esperaban 78.54 puntos)',
      tip: 'Con los paréntesis elevaste al cuadrado "pi * radio" completo. En el área del círculo solo el RADIO va al cuadrado: pi * radio ** 2.'
    }
  ],

  messages: {
    empty: {
      consoleMsg: 'SyntaxError: falta completar la expresión después de "area =".',
      tip: 'El área de un círculo es pi por el radio al cuadrado: pi * radio ** 2. Con pi = 3.1416 y radio = 5, esto genera los 78.54 puntos de energía del portal.'
    },
    notGeneral: {
      consoleMsg: 'Resultado correcto, pero solo con radio = 5.',
      tip: 'Tu expresión da 78.54 con radio = 5, pero no usa la fórmula con las variables "pi" y "radio", así que fallaría con otro círculo. Prueba con "pi * radio ** 2".'
    },
    wrongResult: (value) => ({
      consoleMsg: `${value} (Resultado obtenido fuera de los bloques esperados)`,
      tip: 'Tu código no coincide con ninguno de los bloques de la misión. Recuerda: área del círculo = π × radio². En Python: "pi * radio ** 2". Debe dar 78.54. Si escribiste 3.14 a mano, usa mejor la variable "pi".'
    }),
    invalid: (raw) => ({
      consoleMsg: `Error en la expresión: "${raw}".`,
      tip: 'No pude interpretar esta línea. Usa las variables "pi" y "radio" con los operadores * (multiplicar) y ** (potencia), por ejemplo: pi * radio ** 2.'
    }),
    success: (normalized) =>
      normalized.includes('**')
        ? '¡Excelente! "radio ** 2" eleva el radio al cuadrado (5² = 25) y al multiplicarlo por pi obtienes 78.54: los portales se activan. ¡Úsalos para llegar a la plataforma verde!'
        : '¡Excelente! Multiplicar pi por el radio dos veces da 78.54 y activa los portales. ¡Úsalos para llegar a la plataforma verde!'
  },

  tips: {
    initial: 'Completa la línea 4 (area = ) con la fórmula del área del círculo para abrir los portales.',
    reset: 'Escribe o inserta la fórmula del área del círculo en la línea 4.',
    unlocked: '¡Portales activos! Camina con ← →, párate frente a un portal y pulsa ESPACIO para entrar. Cada portal lleva a la plataforma de su mismo color.'
  },

  createGame: () => new PortalGame()
};

@Component({
  selector: 'app-reto-tres-screen',
  imports: [RouterLink, FormsModule],
  templateUrl: './reto-tres-screen.html',
  styleUrl: './reto-tres-screen.scss'
})
export class RetoTresScreen extends RetoBase {
  readonly cfg = RETO_TRES_CONFIG;
}
