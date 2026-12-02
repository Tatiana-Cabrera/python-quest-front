import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { RetoBase } from '../../core/reto/reto-base';
import { RetoConfig } from '../../core/reto/reto-config';
import { ShooterGame } from '../../core/reto/game/shooter-game';

/** Reto 5 · La esfera de energía: volumen de la esfera (reto integrador). */
export const RETO_CINCO_CONFIG: RetoConfig = {
  missionId: 5,

  vars: { pi: 3.1416, radio: 2 },
  fixedVars: ['pi'],
  reference: (v) => (4 / 3) * v['pi'] * v['radio'] ** 3,
  target: 33.5104,
  tolerance: 0.01,

  snippets: [
    { label: '(4 / 3) * pi * radio ** 3', value: '(4 / 3) * pi * radio ** 3' },
    { label: '4 / 3 * pi * radio ** 3', value: '4 / 3 * pi * radio ** 3' },
    { label: '4 * pi * radio ** 2', value: '4 * pi * radio ** 2' },
    { label: 'pi * radio ** 3', value: 'pi * radio ** 3' },
    { label: '(4 / 3) * pi * radio ** 2', value: '(4 / 3) * pi * radio ** 2' }
  ],

  knownWrong: [
    {
      forms: ['4*pi*radio**2', '4*pi*radio*radio'],
      energy: 99,
      consoleMsg: '50.2656 (Sobrecarga: se esperaban 33.5104 puntos)',
      tip: 'El bloque "4 * pi * radio ** 2" calcula el ÁREA de la superficie de la esfera (su cáscara), no su volumen. El volumen usa el radio al CUBO y la fracción 4/3.'
    },
    {
      forms: ['pi*radio**3'],
      energy: 75,
      consoleMsg: '25.1328 (Energía insuficiente: 75 / 100)',
      tip: 'Vas bien con pi y el radio al cubo, pero falta la fracción 4/3 que distingue a la esfera: (4 / 3) * pi * radio ** 3.'
    },
    {
      forms: ['(4/3)*pi*radio**2', '4/3*pi*radio**2'],
      energy: 50,
      consoleMsg: '16.7552 (Energía insuficiente: 50 / 100)',
      tip: 'Elevaste el radio al cuadrado (** 2), que se usa para áreas. Un volumen es tridimensional: necesita el radio al cubo (** 3).'
    }
  ],

  messages: {
    empty: {
      consoleMsg: 'SyntaxError: falta completar la expresión después de "return".',
      tip: 'El volumen de una esfera es (4/3) × pi × radio al cubo: (4 / 3) * pi * radio ** 3. Con radio = 2 y pi = 3.1416, esto genera los 33.5104 puntos de energía.'
    },
    notGeneral: {
      consoleMsg: 'Resultado correcto, pero solo con radio = 2.',
      tip: 'Tu expresión da 33.5104 con radio = 2, pero con otros radios no coincide con el volumen de la esfera. Revisa que uses la fórmula completa con "pi" y "radio": (4 / 3) * pi * radio ** 3.'
    },
    wrongResult: (value) => ({
      consoleMsg: `${value} (Resultado obtenido fuera de los bloques esperados)`,
      tip: 'Tu código no coincide con ninguno de los bloques de la misión. Recuerda: volumen de la esfera = (4/3) × π × radio³. En Python: "(4 / 3) * pi * radio ** 3". Debe dar 33.5104.'
    }),
    invalid: (raw) => ({
      consoleMsg: `Error en la expresión: "${raw}".`,
      tip: 'No pude interpretar esta línea. Usa "pi" y "radio" con los operadores * (multiplicar), / (dividir) y ** (potencia), por ejemplo: (4 / 3) * pi * radio ** 3.'
    }),
    success: () =>
      '¡Excelente! Tu función calcula (4/3) × 3.1416 × 2³ = 33.5104 y la esfera de energía se enciende por completo. ¡Elimina a los bugs con tus esferas!'
  },

  tips: {
    initial: 'Reto final: completa la línea 4 (return ) con el volumen de la esfera usando pi y radio.',
    reset: 'Escribe o inserta la fórmula del volumen de la esfera después de return.',
    unlocked: '¡Esfera lista! Usa ↑ ↓ para cambiar de carril y ESPACIO para lanzar esferas de energía a los bugs.'
  },

  createGame: () => new ShooterGame()
};

@Component({
  selector: 'app-reto-cinco-screen',
  imports: [RouterLink, FormsModule],
  templateUrl: './reto-cinco-screen.html',
  styleUrl: './reto-cinco-screen.scss'
})
export class RetoCincoScreen extends RetoBase {
  readonly cfg = RETO_CINCO_CONFIG;
}
