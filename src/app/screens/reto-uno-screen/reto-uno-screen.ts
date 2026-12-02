import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { RetoBase } from '../../core/reto/reto-base';
import { RetoConfig } from '../../core/reto/reto-config';
import { PlatformerGame } from '../../core/reto/game/platformer-game';

/** Reto 1 · El puente cuadrado: área del cuadrado, variables y print(). */
export const RETO_UNO_CONFIG: RetoConfig = {
  missionId: 1,

  vars: { lado: 10 },
  fixedVars: [],
  reference: (v) => v['lado'] ** 2,
  target: 100,
  tolerance: 0.001,

  snippets: [
    { label: 'lado * lado', value: 'lado * lado' },
    { label: 'lado ** 2', value: 'lado ** 2' },
    { label: 'lado + lado', value: 'lado + lado' },
    { label: 'lado * 4', value: 'lado * 4' },
    { label: 'print(area)', value: 'print(area)' }
  ],

  knownWrong: [
    {
      forms: ['lado+lado'],
      energy: 20,
      consoleMsg: '20 (Energía insuficiente: 20 / 100)',
      tip: 'El bloque "lado + lado" suma dos lados del cuadrado (10 + 10 = 20), lo cual solo mide dos bordes. Para reparar el puente necesitamos su área (superficie completa), no una suma de lados.'
    },
    {
      forms: ['lado*4', '4*lado'],
      energy: 40,
      consoleMsg: '40 (Energía insuficiente: 40 / 100)',
      tip: 'El bloque "lado * 4" calcula el perímetro del cuadrado (la suma de sus 4 bordes: 10 × 4 = 40). Para activar el puente necesitamos el área (el espacio interior), multiplicando lado por lado.'
    },
    {
      forms: ['print(area)'],
      energy: 0,
      consoleMsg: 'NameError / Acción incorrecta en la asignación de "area".',
      tip: 'El bloque "print(area)" sirve para mostrar un resultado en la consola, no para calcular un valor numérico. Además, print(area) ya está escrito automáticamente en la línea 4.'
    }
  ],

  messages: {
    empty: {
      consoleMsg: 'SyntaxError: falta completar la expresión después de "area =".',
      tip: 'Lo que buscamos es calcular el área del cuadrado (su superficie interior) multiplicando su lado por sí mismo: "lado * lado" o "lado ** 2". Con lado = 10, esto genera los 100 puntos de energía necesarios.'
    },
    notGeneral: {
      consoleMsg: 'Resultado correcto, pero solo con lado = 10.',
      tip: 'Tu expresión da 100 con lado = 10, pero no usa la fórmula con la variable "lado", así que fallaría con otro cuadrado. Prueba con "lado * lado" o "lado ** 2".'
    },
    wrongResult: (value) => ({
      consoleMsg: `${value} (Resultado obtenido fuera de los bloques esperados)`,
      tip: 'Tu código no coincide con ninguno de los bloques de la misión. La acción que buscamos es calcular el área del cuadrado usando la variable "lado": multiplicar el lado por sí mismo ("lado * lado") o elevarlo al cuadrado ("lado ** 2") para obtener los 100 puntos de energía del puente.'
    }),
    invalid: (raw) => ({
      consoleMsg: `Error en la expresión: "${raw}".`,
      tip: 'Tu código no pertenece a ninguno de los bloques disponibles. Lo que buscamos en esta línea es expresar la fórmula del área del cuadrado: multiplicar la variable "lado" por sí misma ("lado * lado" o "lado ** 2") para calcular la superficie total de 100 unidades.'
    }),
    success: (normalized) =>
      normalized.includes('**')
        ? '¡Excelente! "lado ** 2" eleva el lado al cuadrado (10² = 100) y activa el puente mágico. ¡Ahora camina hacia el cofre!'
        : '¡Excelente! "lado * lado" multiplica el lado por sí mismo (10 × 10 = 100) y activa el puente mágico. ¡Ahora camina hacia el cofre!'
  },

  tips: {
    initial: 'Completa la línea 3 (area = ) con la fórmula del área del cuadrado para activar el puente.',
    reset: 'Escribe o inserta la fórmula del área del cuadrado en la línea 3.',
    unlocked: '¡Puente reparado! Usa las flechas del teclado (o los botones) y Espacio para recoger las gemas y abrir el cofre.'
  },

  createGame: () =>
    new PlatformerGame({
      bgTop: '#091124',
      bgBottom: '#121d36',
      platformTop: '#10b981',
      build: '#00e676',
      buildIdle: '#f59e0b',
      gem: '#00e676',
      gapStartX: 140,
      gapWidth: 260,
      chestX: 468,
      gems: [
        { x: 205, y: 140 },
        { x: 270, y: 118 },
        { x: 335, y: 140 }
      ]
    })
};

@Component({
  selector: 'app-reto-uno-screen',
  imports: [RouterLink, FormsModule],
  templateUrl: './reto-uno-screen.html',
  styleUrl: './reto-uno-screen.scss'
})
export class RetoUnoScreen extends RetoBase {
  readonly cfg = RETO_UNO_CONFIG;
}
